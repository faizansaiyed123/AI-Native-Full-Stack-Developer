import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app.models.user import User

OWNER_ID = "00000000-0000-4000-8000-000000000001"
EDITOR_ID = "00000000-0000-4000-8000-000000000002"
VIEWER_ID = "00000000-0000-4000-8000-000000000003"
UNSHARED_ID = "00000000-0000-4000-8000-000000000004"


@pytest.fixture
def api_client():
    engine = create_engine(
        "sqlite+pysqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    test_session = sessionmaker(bind=engine, autoflush=False, autocommit=False)

    def override_get_db():
        with test_session() as db:
            yield db

    app.dependency_overrides[get_db] = override_get_db

    with test_session() as db:
        db.add_all(
            [
                User(id=OWNER_ID, email="alex@example.test", display_name="Alex Morgan"),
                User(id=EDITOR_ID, email="sam@example.test", display_name="Sam Lee"),
                User(id=VIEWER_ID, email="taylor@example.test", display_name="Taylor Reed"),
                User(id=UNSHARED_ID, email="casey@example.test", display_name="Casey Park"),
            ]
        )
        db.commit()

    with TestClient(app) as client:
        yield client

    app.dependency_overrides.clear()
    Base.metadata.drop_all(engine)
    engine.dispose()


def test_document_persistence_and_share_permissions(api_client: TestClient) -> None:
    owner_headers = {"X-User-Id": OWNER_ID}
    editor_headers = {"X-User-Id": EDITOR_ID}
    viewer_headers = {"X-User-Id": VIEWER_ID}
    unshared_headers = {"X-User-Id": UNSHARED_ID}
    original_content = {
        "type": "doc",
        "content": [
            {
                "type": "paragraph",
                "content": [{"type": "text", "text": "Saved draft"}],
            }
        ],
    }

    created = api_client.post(
        "/api/v1/documents",
        headers=owner_headers,
        json={"title": "Project notes", "content": original_content},
    )
    assert created.status_code == 201
    document_id = created.json()["id"]
    assert created.json()["content"] == original_content
    assert created.json()["access_role"] == "owner"

    editor_share = api_client.post(
        f"/api/v1/documents/{document_id}/shares",
        headers=owner_headers,
        json={"user_id": EDITOR_ID, "permission": "editor"},
    )
    viewer_share = api_client.post(
        f"/api/v1/documents/{document_id}/shares",
        headers=owner_headers,
        json={"user_id": VIEWER_ID, "permission": "viewer"},
    )
    assert editor_share.status_code == 201
    assert viewer_share.status_code == 201

    updated_content = {
        "type": "doc",
        "content": [
            {
                "type": "paragraph",
                "content": [{"type": "text", "text": "Edited by Sam"}],
            }
        ],
    }
    updated = api_client.patch(
        f"/api/v1/documents/{document_id}",
        headers=editor_headers,
        json={"content": updated_content},
    )
    assert updated.status_code == 200
    assert updated.json()["content"] == updated_content

    reopened = api_client.get(
        f"/api/v1/documents/{document_id}",
        headers=owner_headers,
    )
    assert reopened.status_code == 200
    assert reopened.json()["content"] == updated_content

    viewer_read = api_client.get(
        f"/api/v1/documents/{document_id}",
        headers=viewer_headers,
    )
    assert viewer_read.status_code == 200
    assert viewer_read.json()["access_role"] == "viewer"

    viewer_edit = api_client.patch(
        f"/api/v1/documents/{document_id}",
        headers=viewer_headers,
        json={"title": "Not allowed"},
    )
    assert viewer_edit.status_code == 403

    unshared_read = api_client.get(
        f"/api/v1/documents/{document_id}",
        headers=unshared_headers,
    )
    assert unshared_read.status_code == 404


def test_plain_text_import_creates_editable_document(api_client: TestClient) -> None:
    response = api_client.post(
        "/api/v1/documents/import",
        headers={"X-User-Id": OWNER_ID},
        files={"file": ("meeting-notes.txt", b"First line\nSecond line", "text/plain")},
    )

    assert response.status_code == 201
    body = response.json()
    assert body["title"] == "meeting-notes"
    assert body["content"]["type"] == "doc"
    assert body["content"]["content"][0]["content"][0]["text"] == "First line"
    assert body["content"]["content"][1]["content"][0]["text"] == "Second line"


def test_document_routes_require_a_known_demo_user(api_client: TestClient) -> None:
    response = api_client.get("/api/v1/documents")
    assert response.status_code == 401

    unknown_user = api_client.get(
        "/api/v1/documents",
        headers={"X-User-Id": "not-a-seeded-user"},
    )
    assert unknown_user.status_code == 401


def test_only_owner_can_manage_shares_and_revoke_access(api_client: TestClient) -> None:
    owner_headers = {"X-User-Id": OWNER_ID}
    editor_headers = {"X-User-Id": EDITOR_ID}
    viewer_headers = {"X-User-Id": VIEWER_ID}

    created = api_client.post(
        "/api/v1/documents",
        headers=owner_headers,
        json={"title": "Access control notes"},
    )
    assert created.status_code == 201
    document_id = created.json()["id"]

    for shared_user_id, permission in (
        (EDITOR_ID, "editor"),
        (VIEWER_ID, "viewer"),
    ):
        response = api_client.post(
            f"/api/v1/documents/{document_id}/shares",
            headers=owner_headers,
            json={"user_id": shared_user_id, "permission": permission},
        )
        assert response.status_code == 201

    editor_cannot_list_shares = api_client.get(
        f"/api/v1/documents/{document_id}/shares",
        headers=editor_headers,
    )
    assert editor_cannot_list_shares.status_code == 403

    editor_cannot_grant_access = api_client.post(
        f"/api/v1/documents/{document_id}/shares",
        headers=editor_headers,
        json={"user_id": UNSHARED_ID, "permission": "viewer"},
    )
    assert editor_cannot_grant_access.status_code == 403

    viewer_cannot_delete = api_client.delete(
        f"/api/v1/documents/{document_id}",
        headers=viewer_headers,
    )
    assert viewer_cannot_delete.status_code == 403

    revoked = api_client.delete(
        f"/api/v1/documents/{document_id}/shares/{VIEWER_ID}",
        headers=owner_headers,
    )
    assert revoked.status_code == 204

    revoked_user_loses_access = api_client.get(
        f"/api/v1/documents/{document_id}",
        headers=viewer_headers,
    )
    assert revoked_user_loses_access.status_code == 404

    deleted = api_client.delete(
        f"/api/v1/documents/{document_id}",
        headers=owner_headers,
    )
    assert deleted.status_code == 204
