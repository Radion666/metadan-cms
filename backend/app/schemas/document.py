from pydantic import BaseModel
from typing import Optional
from datetime import datetime


# === Document schemas ===

class DocumentBase(BaseModel):
    slug: str
    title: str
    content: str
    category: str = "legal"
    is_published: bool = False
    meta: Optional[dict] = None


class DocumentCreate(DocumentBase):
    pass


class DocumentUpdate(BaseModel):
    slug: Optional[str] = None
    title: Optional[str] = None
    content: Optional[str] = None
    category: Optional[str] = None
    is_published: Optional[bool] = None
    meta: Optional[dict] = None


class DocumentResponse(DocumentBase):
    id: int
    version: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class DocumentListItem(BaseModel):
    """Short version for list endpoints."""
    id: int
    slug: str
    title: str
    category: str
    is_published: bool
    version: int
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# === ApiKey schemas ===

class ApiKeyCreate(BaseModel):
    domain: str


class ApiKeyResponse(BaseModel):
    id: int
    key: str
    domain: str
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True