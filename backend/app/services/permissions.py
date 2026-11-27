from sqlalchemy.orm import Session

from app.models.document import Document
from app.models.document_share import DocumentShare


def get_access_role(db: Session, document: Document, user_id: str) -> str | None:
    if document.owner_id == user_id:
        return "owner"

    share = db.get(DocumentShare, (document.id, user_id))
    return share.permission if share else None
