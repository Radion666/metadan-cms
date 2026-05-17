import { useEffect, useState, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import { api } from '../lib/api'
import type { BlogPostRendered, BlogPostListItem } from '../types'

export default function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>()
  const [post, setPost] = useState<BlogPostRendered | null>(null)
  const [recentPosts, setRecentPosts] = useState<BlogPostListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const contentRef = useRef<HTMLDivElement>(null)
  const coverRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!slug) return
    setLoading(true)
    setError('')
    api.get<BlogPostRendered>(`/blog/${slug}`)
      .then((data) => {
        setPost(data)
        document.title = `${data.title} | Блог Metadan.ru`
      })
      .catch(() => setError(`Статья "${slug}" не найдена.`))
      .finally(() => setLoading(false))
  }, [slug])

  // Load recent posts for sidebar
  useEffect(() => {
    api.get<BlogPostListItem[]>('/blog?limit=5')
      .then(setRecentPosts)
      .catch(() => {})
  }, [])

  // Load canvas effect for cover if needed
  useEffect(() => {
    if (!post || post.cover_type !== 'canvas' || !post.cover_value || !coverRef.current) return

    const script = document.createElement('script')
    const effectUrl = `/effects/${post.cover_value}.js`
    script.src = effectUrl
    script.onload = () => {
      // Convention: window.effect1, window.effect2, etc.
      // Try to find the effect function by name convention
      const effectName = post.cover_value!.replace('canvas_', 'effect')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const effectFunc = (window as any)[effectName]
      if (typeof effectFunc === 'function') {
        effectFunc(coverRef.current)
      }
    }
    document.body.appendChild(script)

    return () => {
      script.remove()
    }
  }, [post])

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return ''
    const date = new Date(dateStr)
    return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
  }

  const renderCover = () => {
    if (!post) return null

    if (post.cover_type === 'image' && post.cover_value) {
      return (
        <div className="blog-post__cover blog-post__cover--image">
          <img src={post.cover_value} alt={post.title} />
          {post.cover_title && (
            <div className="blog-post__cover-overlay">
              <h2 className="blog-post__cover-title">{post.cover_title}</h2>
            </div>
          )}
        </div>
      )
    }

    if (post.cover_type === 'canvas' && post.cover_value) {
      return (
        <div className="blog-post__cover blog-post__cover--canvas">
          <canvas ref={coverRef} className="blog-post__canvas" />
          {post.cover_title && (
            <div className="blog-post__cover-overlay blog-post__cover-overlay--canvas">
              <h2 className="blog-post__cover-title">{post.cover_title}</h2>
            </div>
          )}
        </div>
      )
    }

    if (post.cover_type === 'miniapp' && post.cover_value) {
      return (
        <div className="blog-post__cover blog-post__cover--miniapp">
          <iframe
            src={post.cover_value}
            className="blog-post__iframe"
            title={post.title}
            loading="lazy"
          />
          {post.cover_title && (
            <div className="blog-post__cover-overlay blog-post__cover-overlay--miniapp">
              <h2 className="blog-post__cover-title">{post.cover_title}</h2>
            </div>
          )}
        </div>
      )
    }

    return null
  }

  return (
    <div className="blog-page theme-dark">
      <header className="blog-header">
        <div className="blog-header__inner">
          <Link to="/" className="blog-header__logo">
            <img src="/svg/logo_vertical.svg" alt="METADAN" width={50} height={30} />
          </Link>
          <Link to="/blog" className="blog-header__back">← Блог</Link>
          <Link to="/" className="blog-header__back">Главная</Link>
        </div>
      </header>

      {loading && <div className="blog-loading">Загрузка статьи...</div>}
      {error && <div className="blog-error">{error}</div>}

      {!loading && !error && post && (
        <article className="blog-post">
          {renderCover()}

          <div className="blog-post__container">
            <div className="blog-post__header">
              <div className="blog-post__meta">
                {post.published_at && (
                  <time className="blog-post__date">{formatDate(post.published_at)}</time>
                )}
                <span className="blog-post__category">{post.category}</span>
              </div>
              <h1 className="blog-post__title">{post.title}</h1>
              {post.subtitle && <p className="blog-post__subtitle">{post.subtitle}</p>}
              {post.tags && post.tags.length > 0 && (
                <div className="blog-post__tags">
                  {post.tags.map((tag) => (
                    <span key={tag} className="blog-post__tag">{tag}</span>
                  ))}
                </div>
              )}
            </div>

            <div className="blog-post__content">
              <div className="blog-post__article" ref={contentRef} dangerouslySetInnerHTML={{ __html: post.html }} />
            </div>

            {recentPosts.length > 1 && (
              <aside className="blog-post__sidebar">
                <h3 className="blog-post__sidebar-title">Другие статьи</h3>
                <ul className="blog-post__sidebar-list">
                  {recentPosts
                    .filter((p) => p.slug !== post.slug)
                    .slice(0, 4)
                    .map((p) => (
                      <li key={p.id}>
                        <Link to={`/blog/${p.slug}`} className="blog-post__sidebar-link">
                          {p.title}
                        </Link>
                      </li>
                    ))}
                </ul>
              </aside>
            )}
          </div>
        </article>
      )}

      <footer className="blog-footer">
        <span>© {new Date().getFullYear()} LLC Corvin Group</span>
      </footer>
    </div>
  )
}