import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../lib/api'
import type { BlogPostListItem } from '../../types'

export default function BlogPage() {
  const [posts, setPosts] = useState<BlogPostListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadPosts = () => {
    setLoading(true)
    api.get<BlogPostListItem[]>('/admin/blog')
      .then(setPosts)
      .catch(() => setError('Ошибка загрузки статей'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { loadPosts() }, [])

  const handleDelete = async (post: BlogPostListItem) => {
    if (!confirm(`Удалить статью "${post.title}"?`)) return
    try {
      await api.delete(`/admin/blog/${post.id}`)
      loadPosts()
    } catch {
      setError('Ошибка удаления')
    }
  }

  const handleTogglePublish = async (post: BlogPostListItem) => {
    try {
      await api.patch(`/admin/blog/${post.id}/publish`, {})
      loadPosts()
    } catch {
      setError('Ошибка изменения статуса')
    }
  }

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '—'
    const date = new Date(dateStr)
    return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' })
  }

  const coverTypeLabels: Record<string, string> = {
    none: '—',
    image: '🖼 Изобр.',
    canvas: '🎨 Canvas',
    miniapp: '⚡ Мини-апп',
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-6)' }}>
        <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)', margin: 0 }}>
          Блог
        </h1>
        <Link
          to="/admin/blog/new"
          style={{ padding: '8px 16px', background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', textDecoration: 'none', fontSize: 14 }}
        >
          + Новая статья
        </Link>
      </div>

      {error && <div style={{ color: 'red', marginBottom: 16 }}>{error}</div>}

      {loading ? (
        <p>Загрузка...</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid var(--border-color)' }}>
              <th style={{ textAlign: 'left', padding: '8px 12px' }}>Заголовок</th>
              <th style={{ textAlign: 'left', padding: '8px 12px' }}>Slug</th>
              <th style={{ textAlign: 'center', padding: '8px 12px' }}>Обложка</th>
              <th style={{ textAlign: 'left', padding: '8px 12px' }}>Категория</th>
              <th style={{ textAlign: 'center', padding: '8px 12px' }}>Статус</th>
              <th style={{ textAlign: 'left', padding: '8px 12px' }}>Дата</th>
              <th style={{ textAlign: 'right', padding: '8px 12px' }}>Действия</th>
            </tr>
          </thead>
          <tbody>
            {posts.map((post) => (
              <tr key={post.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                <td style={{ padding: '8px 12px', maxWidth: 250, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {post.title}
                </td>
                <td style={{ padding: '8px 12px', fontFamily: 'monospace', fontSize: 13 }}>
                  {post.slug}
                </td>
                <td style={{ textAlign: 'center', padding: '8px 12px', fontSize: 13 }}>
                  {coverTypeLabels[post.cover_type] || post.cover_type}
                </td>
                <td style={{ padding: '8px 12px' }}>{post.category}</td>
                <td style={{ textAlign: 'center', padding: '8px 12px' }}>
                  <button
                    onClick={() => handleTogglePublish(post)}
                    style={{
                      padding: '2px 8px',
                      borderRadius: 4,
                      fontSize: 12,
                      border: 'none',
                      cursor: 'pointer',
                      background: post.is_published ? 'rgba(76,175,80,0.2)' : 'rgba(255,152,0,0.2)',
                      color: post.is_published ? '#4caf50' : '#ff9800',
                    }}
                  >
                    {post.is_published ? 'Опубликован' : 'Черновик'}
                  </button>
                </td>
                <td style={{ padding: '8px 12px', fontSize: 13 }}>
                  {formatDate(post.published_at || post.updated_at)}
                </td>
                <td style={{ textAlign: 'right', padding: '8px 12px', whiteSpace: 'nowrap' }}>
                  <Link
                    to={`/admin/blog/${post.id}/edit`}
                    style={{ marginRight: 8, color: 'var(--accent)', textDecoration: 'none' }}
                  >
                    ✏️
                  </Link>
                  <button
                    onClick={() => handleDelete(post)}
                    style={{ background: 'none', border: 'none', color: '#ef5350', cursor: 'pointer' }}
                  >
                    🗑
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}