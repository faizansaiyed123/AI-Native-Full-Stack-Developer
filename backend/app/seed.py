from app.db.session import SessionLocal
from app.models.document import Document
from app.models.document_share import DocumentShare
from app.models.user import User

DEMO_USERS = (
    {
        "id": "00000000-0000-4000-8000-000000000001",
        "email": "alex@demo.local",
        "display_name": "Alex Morgan",
    },
    {
        "id": "00000000-0000-4000-8000-000000000002",
        "email": "sam@demo.local",
        "display_name": "Sam Lee",
    },
    {
        "id": "00000000-0000-4000-8000-000000000003",
        "email": "taylor@demo.local",
        "display_name": "Taylor Reed",
    },
)

DEMO_DOCUMENT_ID = "10000000-0000-4000-8000-000000000001"


def seed_demo_data() -> None:
    with SessionLocal() as db:
        for user_data in DEMO_USERS:
            user = db.get(User, user_data["id"])
            if user is None:
                db.add(User(**user_data))

        db.flush()

        document = db.get(Document, DEMO_DOCUMENT_ID)
        if document is None:
            document = Document(
                id=DEMO_DOCUMENT_ID,
                owner_id=DEMO_USERS[0]["id"],
                title="Welcome to your workspace",
                content={
                    "type": "doc",
                    "content": [
                        {
                            "type": "heading",
                            "attrs": {"level": 1},
                            "content": [{"type": "text", "text": "Your shared workspace"}],
                        },
                        {
                            "type": "paragraph",
                            "content": [
                                {
                                    "type": "text",
                                    "text": "This sample document demonstrates saved rich text and role-based sharing.",
                                }
                            ],
                        },
                        {
                            "type": "bulletList",
                            "content": [
                                {
                                    "type": "listItem",
                                    "content": [
                                        {
                                            "type": "paragraph",
                                            "content": [
                                                {"type": "text", "text": "Alex owns this document."}
                                            ],
                                        }
                                    ],
                                },
                                {
                                    "type": "listItem",
                                    "content": [
                                        {
                                            "type": "paragraph",
                                            "content": [
                                                {"type": "text", "text": "Sam can edit it."}
                                            ],
                                        }
                                    ],
                                },
                                {
                                    "type": "listItem",
                                    "content": [
                                        {
                                            "type": "paragraph",
                                            "content": [
                                                {"type": "text", "text": "Taylor can view it."}
                                            ],
                                        }
                                    ],
                                },
                            ],
                        },
                    ],
                },
            )
            db.add(document)
            db.flush()

        demo_shares = (
            (DEMO_USERS[1]["id"], "editor"),
            (DEMO_USERS[2]["id"], "viewer"),
        )
        for shared_user_id, permission in demo_shares:
            share = db.get(DocumentShare, (DEMO_DOCUMENT_ID, shared_user_id))
            if share is None:
                db.add(
                    DocumentShare(
                        document_id=DEMO_DOCUMENT_ID,
                        user_id=shared_user_id,
                        permission=permission,
                    )
                )
            else:
                share.permission = permission

        db.commit()


if __name__ == "__main__":
    seed_demo_data()
    print("Demo users and sample document are ready.")
