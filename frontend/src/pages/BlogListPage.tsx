import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import type { BlogPostListItem } from '../types'

export default function BlogListPage() {
  const [posts, setPosts] = useState<BlogPostListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    document.title = 'Блог | Metadan.ru'
    loadPosts()
  }, [])

  const loadPosts = async () => {
    try {
      const data = await api.get<BlogPostListItem[]>('/blog?limit=50')
      setPosts(data)
    } catch {
      setError('Ошибка загрузки статей')
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return ''
    const date = new Date(dateStr)
    return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
  }

  const renderCover = (post: BlogPostListItem) => {
    if (post.cover_type === 'image' && post.cover_value) {
      return (
        <div className="blog-card__cover blog-card__cover--image">
          <img src={post.cover_value} alt={post.title} />
          {post.cover_title && <div className="blog-card__cover-overlay"><span>{post.cover_title}</span></div>}
        </div>
      )
    }
    if (post.cover_type === 'canvas' && post.cover_value) {
      return (
        <div className="blog-card__cover blog-card__cover--canvas">
          <div className="blog-card__cover-canvas-placeholder">
            <span className="blog-card__cover-icon">🎨</span>
            {post.cover_title && <span className="blog-card__cover-label">{post.cover_title}</span>}
          </div>
        </div>
      )
    }
    if (post.cover_type === 'miniapp' && post.cover_value) {
      return (
        <div className="blog-card__cover blog-card__cover--miniapp">
          <div className="blog-card__cover-canvas-placeholder">
            <span className="blog-card__cover-icon">⚡</span>
            {post.cover_title && <span className="blog-card__cover-label">{post.cover_title}</span>}
          </div>
        </div>
      )
    }
    // no cover — placeholder
    return (
      <div className="blog-card__cover blog-card__cover--none">
        <span className="blog-card__cover-icon">📝</span>
      </div>
    )
  }

  return (
    <div className="blog-page theme-dark">
      <header className="blog-header">
        <div className="blog-header__inner">
          <Link to="/" className="blog-header__logo">
            <img src="/svg/logo_vertical.svg" alt="METADAN" width={50} height={30} />
          </Link>
          <h1 className="blog-header__title">Блог</h1>
          <Link to="/" className="blog-header__back">← На главную</Link>
        </div>
      </header>

      <main className="blog-list">
        {loading && <div className="blog-loading">Загрузка статей...</div>}
        {error && <div className="blog-error">{error}</div>}

        {!loading && !error && posts.length === 0 && (
          <div className="blog-empty">
            <h2>Пока нет статей</h2>
            <p>Возвращайтесь позже — мы готовим интересные материалы.</p>
          </div>
        )}

        {!loading && !error && posts.length > 0 && (
          <div className="blog-grid">
            {posts.map((post) => (
              <Link to={`/blog/${post.slug}`} key={post.id} className="blog-card">
                {renderCover(post)}
                <div className="blog-card__body">
                  <div className="blog-card__meta">
                    {post.published_at && (
                      <time className="blog-card__date">{formatDate(post.published_at)}</time>
                    )}
                    <span className="blog-card__category">{post.category}</span>
                  </div>
                  <h2 className="blog-card__title">{post.title}</h2>
                  {post.subtitle && <p className="blog-card__subtitle">{post.subtitle}</p>}
                  {post.excerpt && <p className="blog-card__excerpt">{post.excerpt}</p>}
                  {post.tags && post.tags.length > 0 && (
                    <div className="blog-card__tags">
                      {post.tags.map((tag) => (
                        <span key={tag} className="blog-card__tag">{tag}</span>
                      ))}
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      <footer className="blog-footer">
        <span>© {new Date().getFullYear()} LLC Corvin Group</span>
      </footer>
    </div>
  )
}