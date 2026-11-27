from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class ShareCreate(BaseModel):
    user_id: str = Field(min_length=1, max_length=36)
    permission: Literal["viewer", "editor"] = "viewer"


class ShareRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    user_id: str
    email: str
    display_name: str
    permission: Literal["viewer", "editor"]
    created_at: datetime
