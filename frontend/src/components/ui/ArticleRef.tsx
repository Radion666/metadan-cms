import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../lib/api'
import type { BlogPostListItem } from '../../types'

interface ArticleRefProps {
  slug: string
  title?: string
  children?: React.ReactNode
}

/**
 * Сноска на статью блога — используется на страницах сайта
 * рядом с описываемым функционалом (canvas-эффект, мини-приложение и т.д.)
 * 
 * Примеры использования:
 * <ArticleRef slug="canvas-effects-deep-dive" />
 * <ArticleRef slug="canvas-effects-deep-dive" title="Подробнее о canvas-эффектах" />
 * <ArticleRef slug="canvas-effects-deep-dive">Как работают canvas-анимации →</ArticleRef>
 */
export default function ArticleRef({ slug, title, children }: ArticleRefProps) {
  const [post, setPost] = useState<BlogPostListItem | null>(null)

  useEffect(() => {
    api.get<BlogPostListItem[]>(`/blog?limit=100`)
      .then((posts) => {
        const found = posts.find((p) => p.slug === slug)
        setPost(found || null)
      })
      .catch(() => setPost(null))
  }, [slug])

  const displayTitle = children || title || post?.title || slug

  return (
    <Link to={`/blog/${slug}`} className="article-ref">
      <span className="article-ref__icon">📝</span>
      <span className="article-ref__text">{displayTitle}</span>
      <span className="article-ref__arrow">→</span>
    </Link>
  )
}