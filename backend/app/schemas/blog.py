from pydantic import BaseModel, ConfigDict
from typing import Optional, List
from datetime import datetime


# === BlogPost schemas ===

class BlogPostBase(BaseModel):
    slug: str
    title: str
    subtitle: Optional[str] = None
    content: str
    cover_type: str = "none"  # "none" | "image" | "canvas" | "miniapp"
    cover_value: Optional[str] = None
    cover_title: Optional[str] = None
    excerpt: Optional[str] = None
    category: str = "general"
    tags: Optional[List[str]] = None
    is_published: bool = False
    meta: Optional[dict] = None


class BlogPostCreate(BlogPostBase):
    pass


class BlogPostUpdate(BaseModel):
    slug: Optional[str] = None
    title: Optional[str] = None
    subtitle: Optional[str] = None
    content: Optional[str] = None
    cover_type: Optional[str] = None
    cover_value: Optional[str] = None
    cover_title: Optional[str] = None
    excerpt: Optional[str] = None
    category: Optional[str] = None
    tags: Optional[List[str]] = None
    is_published: Optional[bool] = None
    meta: Optional[dict] = None


class BlogPostResponse(BlogPostBase):
    id: int
    version: int
    published_at: Optional[datetime] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class BlogPostListItem(BaseModel):
    """Short version for list endpoints — used in blog cards."""
    id: int
    slug: str
    title: str
    subtitle: Optional[str] = None
    cover_type: str = "none"
    cover_value: Optional[str] = None
    cover_title: Optional[str] = None
    excerpt: Optional[str] = None
    category: str
    tags: Optional[List[str]] = None
    is_published: bool
    published_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class BlogPostRendered(BaseModel):
    """Blog post with rendered HTML content — for public reading."""
    id: int
    slug: str
    title: str
    subtitle: Optional[str] = None
    html: str
    cover_type: str = "none"
    cover_value: Optional[str] = None
    cover_title: Optional[str] = None
    excerpt: Optional[str] = None
    category: str
    tags: Optional[List[str]] = None
    meta: Optional[dict] = None
    published_at: Optional[datetime] = None
    created_at: datetime
    updated_at: Optional[datetime] = None


class BlogTagList(BaseModel):
    """List of all unique tags used in published posts."""
    tags: List[str]