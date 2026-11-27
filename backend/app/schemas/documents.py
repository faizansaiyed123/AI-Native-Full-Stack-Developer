from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class DocumentCreate(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    content: dict[str, Any] | None = None

    @field_validator("title")
    @classmethod
    def title_must_contain_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Title cannot be empty.")
        return value

    @field_validator("content")
    @classmethod
    def validate_rich_text(cls, value: dict[str, Any] | None) -> dict[str, Any] | None:
        if value is not None and (
            value.get("type") != "doc" or not isinstance(value.get("content"), list)
        ):
            raise ValueError("Content must be a Tiptap document JSON object.")
        return value


class DocumentUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=120)
    content: dict[str, Any] | None = None

    @field_validator("title")
    @classmethod
    def title_must_contain_text(cls, value: str | None) -> str | None:
        if value is None:
            return value
        value = value.strip()
        if not value:
            raise ValueError("Title cannot be empty.")
        return value

    @field_validator("content")
    @classmethod
    def validate_rich_text(cls, value: dict[str, Any] | None) -> dict[str, Any] | None:
        if value is not None and (
            value.get("type") != "doc" or not isinstance(value.get("content"), list)
        ):
            raise ValueError("Content must be a Tiptap document JSON object.")
        return value

    @model_validator(mode="after")
    def require_at_least_one_change(self) -> "DocumentUpdate":
        if not self.model_fields_set:
            raise ValueError("At least one field must be provided.")
        return self


class DocumentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    owner_id: str
    title: str
    content: dict[str, Any]
    access_role: str
    created_at: datetime
    updated_at: datetime
