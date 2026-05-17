from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, JSON
from sqlalchemy.sql import func
from app.database import Base


class BlogPost(Base):
    __tablename__ = "blog_posts"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String, unique=True, index=True, nullable=False)
    title = Column(String, nullable=False)
    subtitle = Column(String, nullable=True)
    content = Column(Text, nullable=False)  # Markdown
    # Cover: fullscreen cover for the blog post
    # cover_type: "none" | "image" | "canvas" | "miniapp"
    cover_type = Column(String(20), default="none", nullable=False)
    # cover_value: path to image / canvas effect name / mini-app URL
    cover_value = Column(String, nullable=True)
    # Optional title displayed on the cover (for canvas/miniapp covers)
    cover_title = Column(String, nullable=True)
    # Short description for blog cards/listings
    excerpt = Column(String(500), nullable=True)
    category = Column(String(50), default="general", nullable=False)
    tags = Column(JSON, nullable=True)  # ["tag1", "tag2"]
    is_published = Column(Boolean, default=False, nullable=False)
    published_at = Column(DateTime(timezone=True), nullable=True)
    meta = Column(JSON, nullable=True)  # OG tags, SEO description etc.
    version = Column(Integer, default=1, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())