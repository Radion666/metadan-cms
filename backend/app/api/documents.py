from fastapi import APIRouter, Depends, HTTPException, status, Query, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import List, Optional
import markdown
import uuid

from app.database import get_db
from app.models.document import Document, ApiKey
from app.models.user import User
from app.schemas.document import (
    DocumentCreate,
    DocumentUpdate,
    DocumentResponse,
    DocumentListItem,
    ApiKeyCreate,
    ApiKeyResponse,
)
from app.auth.dependencies import get_current_user, get_current_admin

router = APIRouter(prefix="/documents", tags=["documents"])
admin_router = APIRouter(prefix="/admin/documents", tags=["admin-documents"])
embed_router = APIRouter(tags=["embed"])


# =====================
# Public endpoints
# =====================

@router.get("", response_model=List[DocumentListItem])
async def list_published_documents(
    category: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
):
    """List all published documents (public)."""
    query = select(Document).where(Document.is_published == True)
    if category:
        query = query.where(Document.category == category)
    query = query.order_by(Document.title)
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/{slug}", response_model=DocumentResponse)
async def get_document(slug: str, db: AsyncSession = Depends(get_db)):
    """Get a published document by slug (public, returns markdown)."""
    result = await db.execute(
        select(Document).where(Document.slug == slug, Document.is_published == True)
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return doc


@router.get("/{slug}/rendered")
async def get_document_rendered(slug: str, db: AsyncSession = Depends(get_db)):
    """Get a published document rendered as HTML (public)."""
    result = await db.execute(
        select(Document).where(Document.slug == slug, Document.is_published == True)
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    html = markdown.markdown(
        doc.content,
        extensions=["extra", "toc", "nl2br"],
    )
    return {
        "slug": doc.slug,
        "title": doc.title,
        "html": html,
        "meta": doc.meta,
        "updated_at": doc.updated_at or doc.created_at,
    }


# =====================
# Admin endpoints
# =====================

@admin_router.get("", response_model=List[DocumentListItem])
async def list_all_documents(
    category: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    """List all documents including drafts (admin only)."""
    query = select(Document)
    if category:
        query = query.where(Document.category == category)
    query = query.order_by(Document.title)
    result = await db.execute(query)
    return result.scalars().all()


@admin_router.post("", response_model=DocumentResponse, status_code=201)
async def create_document(
    data: DocumentCreate,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    """Create a new document (admin only)."""
    # Check slug uniqueness
    existing = await db.execute(select(Document).where(Document.slug == data.slug))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail=f"Document with slug '{data.slug}' already exists")

    doc = Document(**data.model_dump())
    db.add(doc)
    await db.commit()
    await db.refresh(doc)
    return doc


@admin_router.get("/{doc_id}", response_model=DocumentResponse)
async def get_admin_document(doc_id: int, db: AsyncSession = Depends(get_db), admin: User = Depends(get_current_admin)):
    """Get any document by ID (admin only, includes drafts)."""
    result = await db.execute(select(Document).where(Document.id == doc_id))
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return doc


@admin_router.put("/{doc_id}", response_model=DocumentResponse)
async def update_document(
    doc_id: int,
    data: DocumentUpdate,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    """Update a document (admin only)."""
    result = await db.execute(select(Document).where(Document.id == doc_id))
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    update_data = data.model_dump(exclude_unset=True)

    # If slug changed, check uniqueness
    if "slug" in update_data and update_data["slug"] != doc.slug:
        existing = await db.execute(select(Document).where(Document.slug == update_data["slug"]))
        if existing.scalar_one_or_none():
            raise HTTPException(status_code=400, detail=f"Slug '{update_data['slug']}' already taken")

    # If content changed, bump version
    if "content" in update_data and update_data["content"] != doc.content:
        doc.version += 1

    for key, value in update_data.items():
        setattr(doc, key, value)

    await db.commit()
    await db.refresh(doc)
    return doc


@admin_router.delete("/{doc_id}", status_code=204)
async def delete_document(
    doc_id: int,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    """Delete a document (admin only)."""
    result = await db.execute(select(Document).where(Document.id == doc_id))
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    await db.delete(doc)
    await db.commit()


# =====================
# API Keys (admin)
# =====================

@admin_router.get("/keys", response_model=List[ApiKeyResponse])
async def list_api_keys(db: AsyncSession = Depends(get_db), admin: User = Depends(get_current_admin)):
    result = await db.execute(select(ApiKey).order_by(ApiKey.created_at.desc()))
    return result.scalars().all()


@admin_router.post("/keys", response_model=ApiKeyResponse, status_code=201)
async def create_api_key(
    data: ApiKeyCreate,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    new_key = ApiKey(key=str(uuid.uuid4()), domain=data.domain)
    db.add(new_key)
    await db.commit()
    await db.refresh(new_key)
    return new_key


@admin_router.delete("/keys/{key_id}", status_code=204)
async def delete_api_key(
    key_id: int,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    result = await db.execute(select(ApiKey).where(ApiKey.id == key_id))
    key_obj = result.scalar_one_or_none()
    if not key_obj:
        raise HTTPException(status_code=404, detail="API key not found")
    await db.delete(key_obj)
    await db.commit()


# =====================
# Embed endpoint
# =====================

@embed_router.get("/embed/{slug}")
async def embed_document(
    slug: str,
    key: str = Query(..., description="API key"),
    request: Request = None,
    db: AsyncSession = Depends(get_db),
):
    """Get document HTML for embedding on external sites (requires API key)."""
    # Validate API key
    result = await db.execute(select(ApiKey).where(ApiKey.key == key, ApiKey.is_active == True))
    api_key = result.scalar_one_or_none()
    if not api_key:
        raise HTTPException(status_code=403, detail="Invalid API key")

    # Check origin domain
    origin = request.headers.get("origin", "") if request else ""
    # Extract domain from origin
    if origin:
        from urllib.parse import urlparse
        parsed = urlparse(origin)
        origin_domain = parsed.hostname or ""
    else:
        origin_domain = ""

    # Allow if domain matches or no origin (direct access)
    if origin_domain and api_key.domain != "*" and origin_domain not in api_key.domain:
        raise HTTPException(status_code=403, detail="Domain not allowed for this API key")

    # Get document
    result = await db.execute(
        select(Document).where(Document.slug == slug, Document.is_published == True)
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    html = markdown.markdown(
        doc.content,
        extensions=["extra", "toc", "nl2br"],
    )
    return {
        "slug": doc.slug,
        "title": doc.title,
        "html": html,
    }