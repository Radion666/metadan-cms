from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import List, Optional
import markdown
from datetime import datetime

from app.database import get_db
from app.models.blog import BlogPost
from app.models.user import User
from app.schemas.blog import (
    BlogPostCreate,
    BlogPostUpdate,
    BlogPostResponse,
    BlogPostListItem,
    BlogPostRendered,
    BlogTagList,
)
from app.auth.dependencies import get_current_admin

router = APIRouter(prefix="/blog", tags=["blog"])
admin_router = APIRouter(prefix="/admin/blog", tags=["admin-blog"])


# =====================
# Public endpoints
# =====================

@router.get("", response_model=List[BlogPostListItem])
async def list_published_posts(
    category: Optional[str] = Query(None),
    tag: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    """List all published blog posts (public)."""
    query = select(BlogPost).where(BlogPost.is_published == True)

    if category:
        query = query.where(BlogPost.category == category)

    query = query.order_by(BlogPost.published_at.desc().nullslast(), BlogPost.created_at.desc())
    query = query.offset(skip).limit(limit)
    result = await db.execute(query)
    posts = result.scalars().all()

    # Filter by tag in Python (safe across all JSON types)
    if tag:
        posts = [p for p in posts if p.tags and tag in p.tags]

    return posts


@router.get("/tags", response_model=BlogTagList)
async def list_blog_tags(db: AsyncSession = Depends(get_db)):
    """Get all unique tags from published posts."""
    result = await db.execute(
        select(BlogPost.tags).where(BlogPost.is_published == True, BlogPost.tags != None)
    )
    all_tags: set[str] = set()
    for row in result:
        if row[0] and isinstance(row[0], list):
            for tag in row[0]:
                all_tags.add(tag)
    return BlogTagList(tags=sorted(all_tags))


@router.get("/{slug}", response_model=BlogPostRendered)
async def get_blog_post(slug: str, db: AsyncSession = Depends(get_db)):
    """Get a published blog post by slug — returns rendered HTML."""
    result = await db.execute(
        select(BlogPost).where(BlogPost.slug == slug, BlogPost.is_published == True)
    )
    post = result.scalar_one_or_none()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")

    html = markdown.markdown(
        post.content,
        extensions=["extra", "toc", "nl2br", "codehilite"],
    )
    return BlogPostRendered(
        id=post.id,
        slug=post.slug,
        title=post.title,
        subtitle=post.subtitle,
        html=html,
        cover_type=post.cover_type,
        cover_value=post.cover_value,
        cover_title=post.cover_title,
        excerpt=post.excerpt,
        category=post.category,
        tags=post.tags,
        meta=post.meta,
        published_at=post.published_at,
        created_at=post.created_at,
        updated_at=post.updated_at,
    )


@router.get("/{slug}/raw", response_model=BlogPostResponse)
async def get_blog_post_raw(slug: str, db: AsyncSession = Depends(get_db)):
    """Get a published blog post by slug — returns raw markdown."""
    result = await db.execute(
        select(BlogPost).where(BlogPost.slug == slug, BlogPost.is_published == True)
    )
    post = result.scalar_one_or_none()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    return post


# =====================
# Admin endpoints
# =====================

@admin_router.get("", response_model=List[BlogPostListItem])
async def list_all_posts(
    category: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    """List all blog posts including drafts (admin only)."""
    query = select(BlogPost)
    if category:
        query = query.where(BlogPost.category == category)
    query = query.order_by(BlogPost.created_at.desc())
    query = query.offset(skip).limit(limit)
    result = await db.execute(query)
    return result.scalars().all()


@admin_router.post("", response_model=BlogPostResponse, status_code=201)
async def create_blog_post(
    data: BlogPostCreate,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    """Create a new blog post (admin only)."""
    # Check slug uniqueness
    existing = await db.execute(select(BlogPost).where(BlogPost.slug == data.slug))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail=f"Post with slug '{data.slug}' already exists")

    post_data = data.model_dump()
    # Set published_at if publishing for the first time
    if data.is_published:
        post_data["published_at"] = datetime.utcnow()

    post = BlogPost(**post_data)
    db.add(post)
    await db.commit()
    await db.refresh(post)
    return post


@admin_router.get("/{post_id}", response_model=BlogPostResponse)
async def get_admin_post(
    post_id: int,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    """Get any blog post by ID (admin only, includes drafts)."""
    result = await db.execute(select(BlogPost).where(BlogPost.id == post_id))
    post = result.scalar_one_or_none()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    return post


@admin_router.put("/{post_id}", response_model=BlogPostResponse)
async def update_blog_post(
    post_id: int,
    data: BlogPostUpdate,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    """Update a blog post (admin only)."""
    result = await db.execute(select(BlogPost).where(BlogPost.id == post_id))
    post = result.scalar_one_or_none()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")

    update_data = data.model_dump(exclude_unset=True)

    # If slug changed, check uniqueness
    if "slug" in update_data and update_data["slug"] != post.slug:
        existing = await db.execute(select(BlogPost).where(BlogPost.slug == update_data["slug"]))
        if existing.scalar_one_or_none():
            raise HTTPException(status_code=400, detail=f"Slug '{update_data['slug']}' already taken")

    # If content changed, bump version
    if "content" in update_data and update_data["content"] != post.content:
        post.version += 1

    # Handle publish/unpublish
    if "is_published" in update_data:
        if update_data["is_published"] and not post.is_published:
            # Publishing for the first time
            post.published_at = datetime.utcnow()
        elif not update_data["is_published"]:
            # Unpublishing
            post.published_at = None

    for key, value in update_data.items():
        setattr(post, key, value)

    await db.commit()
    await db.refresh(post)
    return post


@admin_router.patch("/{post_id}/publish", response_model=BlogPostResponse)
async def toggle_publish(
    post_id: int,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    """Toggle publish status of a blog post (admin only)."""
    result = await db.execute(select(BlogPost).where(BlogPost.id == post_id))
    post = result.scalar_one_or_none()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")

    post.is_published = not post.is_published
    if post.is_published:
        post.published_at = datetime.utcnow()
    else:
        post.published_at = None

    await db.commit()
    await db.refresh(post)
    return post


@admin_router.delete("/{post_id}", status_code=204)
async def delete_blog_post(
    post_id: int,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    """Delete a blog post (admin only)."""
    result = await db.execute(select(BlogPost).where(BlogPost.id == post_id))
    post = result.scalar_one_or_none()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    await db.delete(post)
    await db.commit()