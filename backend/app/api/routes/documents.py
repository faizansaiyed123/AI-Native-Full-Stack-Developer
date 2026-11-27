from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session, joinedload

from app.api.dependencies import get_current_user
from app.db.session import get_db
from app.models.document import Document, empty_document_content
from app.models.document_share import DocumentShare
from app.models.user import User
from app.schemas.documents import DocumentCreate, DocumentRead, DocumentUpdate
from app.schemas.shares import ShareCreate, ShareRead
from app.services.permissions import get_access_role

router = APIRouter(prefix="/documents", tags=["documents"])

DbSession = Annotated[Session, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]
MAX_IMPORT_BYTES = 1_000_000


def _get_document_or_404(db: Session, document_id: str) -> Document:
    document = db.get(Document, document_id)
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found.")
    return document


def _require_document_role(
    db: Session,
    document: Document,
    user: User,
    allowed_roles: set[str],
) -> str:
    role = get_access_role(db, document, user.id)
    if role is None:
        raise HTTPException(status_code=404, detail="Document not found.")
    if role not in allowed_roles:
        raise HTTPException(status_code=403, detail="You do not have permission to do this.")
    return role


def _document_response(document: Document, role: str) -> DocumentRead:
    return DocumentRead(
        id=document.id,
        owner_id=document.owner_id,
        title=document.title,
        content=document.content,
        access_role=role,
        created_at=document.created_at,
        updated_at=document.updated_at,
    )


@router.get("", response_model=list[DocumentRead])
def list_documents(db: DbSession, user: CurrentUser) -> list[DocumentRead]:
    statement = (
        select(Document)
        .outerjoin(DocumentShare, DocumentShare.document_id == Document.id)
        .where(
            or_(
                Document.owner_id == user.id,
                DocumentShare.user_id == user.id,
            )
        )
        .distinct()
        .order_by(Document.updated_at.desc())
    )
    documents = db.scalars(statement).all()
    return [
        _document_response(document, get_access_role(db, document, user.id) or "viewer")
        for document in documents
    ]


@router.post("", response_model=DocumentRead, status_code=status.HTTP_201_CREATED)
def create_document(
    payload: DocumentCreate,
    db: DbSession,
    user: CurrentUser,
) -> DocumentRead:
    document = Document(
        owner_id=user.id,
        title=payload.title,
        content=payload.content or empty_document_content(),
    )
    db.add(document)
    db.commit()
    db.refresh(document)
    return _document_response(document, "owner")


@router.post("/import", response_model=DocumentRead, status_code=status.HTTP_201_CREATED)
async def import_text_document(
    file: Annotated[UploadFile, File(...)],
    db: DbSession,
    user: CurrentUser,
) -> DocumentRead:
    filename = Path(file.filename or "imported.txt").name
    if Path(filename).suffix.lower() != ".txt":
        raise HTTPException(status_code=415, detail="Only UTF-8 .txt files are supported.")

    raw_content = await file.read(MAX_IMPORT_BYTES + 1)
    if len(raw_content) > MAX_IMPORT_BYTES:
        raise HTTPException(status_code=413, detail="Text files must be 1 MB or smaller.")

    try:
        text_content = raw_content.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise HTTPException(
            status_code=400,
            detail="The uploaded file must use UTF-8 text encoding.",
        ) from exc

    paragraphs = [
        (
            {"type": "paragraph", "content": [{"type": "text", "text": line}]}
            if line
            else {"type": "paragraph"}
        )
        for line in text_content.splitlines()
    ]
    if not paragraphs:
        paragraphs = [{"type": "paragraph"}]

    document = Document(
        owner_id=user.id,
        title=Path(filename).stem[:120] or "Imported document",
        content={"type": "doc", "content": paragraphs},
    )
    db.add(document)
    db.commit()
    db.refresh(document)
    return _document_response(document, "owner")


@router.get("/{document_id}", response_model=DocumentRead)
def get_document(
    document_id: str,
    db: DbSession,
    user: CurrentUser,
) -> DocumentRead:
    document = _get_document_or_404(db, document_id)
    role = _require_document_role(db, document, user, {"owner", "editor", "viewer"})
    return _document_response(document, role)


@router.patch("/{document_id}", response_model=DocumentRead)
def update_document(
    document_id: str,
    payload: DocumentUpdate,
    db: DbSession,
    user: CurrentUser,
) -> DocumentRead:
    document = _get_document_or_404(db, document_id)
    _require_document_role(db, document, user, {"owner", "editor"})

    changes = payload.model_dump(exclude_unset=True)
    if any(value is None for value in changes.values()):
        raise HTTPException(status_code=422, detail="Updated fields cannot be null.")

    for field, value in changes.items():
        setattr(document, field, value)

    db.commit()
    db.refresh(document)
    return _document_response(document, get_access_role(db, document, user.id) or "owner")


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(
    document_id: str,
    db: DbSession,
    user: CurrentUser,
) -> None:
    document = _get_document_or_404(db, document_id)
    _require_document_role(db, document, user, {"owner"})
    db.delete(document)
    db.commit()


@router.get("/{document_id}/shares", response_model=list[ShareRead])
def list_document_shares(
    document_id: str,
    db: DbSession,
    user: CurrentUser,
) -> list[ShareRead]:
    document = _get_document_or_404(db, document_id)
    _require_document_role(db, document, user, {"owner"})
    shares = db.scalars(
        select(DocumentShare)
        .options(joinedload(DocumentShare.user))
        .where(DocumentShare.document_id == document_id)
        .order_by(DocumentShare.created_at)
    ).all()
    return [
        ShareRead(
            user_id=share.user_id,
            email=share.user.email,
            display_name=share.user.display_name,
            permission=share.permission,
            created_at=share.created_at,
        )
        for share in shares
    ]


@router.post(
    "/{document_id}/shares",
    response_model=ShareRead,
    status_code=status.HTTP_201_CREATED,
)
def create_or_update_share(
    document_id: str,
    payload: ShareCreate,
    db: DbSession,
    user: CurrentUser,
) -> ShareRead:
    document = _get_document_or_404(db, document_id)
    _require_document_role(db, document, user, {"owner"})

    if payload.user_id == document.owner_id:
        raise HTTPException(status_code=400, detail="A document owner cannot share with themself.")

    target_user = db.get(User, payload.user_id)
    if target_user is None:
        raise HTTPException(status_code=404, detail="The selected user does not exist.")

    share = db.get(DocumentShare, (document_id, payload.user_id))
    if share is None:
        share = DocumentShare(
            document_id=document_id,
            user_id=payload.user_id,
            permission=payload.permission,
        )
        db.add(share)
    else:
        share.permission = payload.permission

    db.commit()
    db.refresh(share)
    return ShareRead(
        user_id=target_user.id,
        email=target_user.email,
        display_name=target_user.display_name,
        permission=share.permission,
        created_at=share.created_at,
    )


@router.delete(
    "/{document_id}/shares/{shared_user_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def remove_document_share(
    document_id: str,
    shared_user_id: str,
    db: DbSession,
    user: CurrentUser,
) -> None:
    document = _get_document_or_404(db, document_id)
    _require_document_role(db, document, user, {"owner"})

    share = db.get(DocumentShare, (document_id, shared_user_id))
    if share is None:
        raise HTTPException(status_code=404, detail="Share not found.")

    db.delete(share)
    db.commit()
