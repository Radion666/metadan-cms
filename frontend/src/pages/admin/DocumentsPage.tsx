import { useEffect, useState } from 'react'
import { api } from '../../lib/api'

interface DocumentItem {
  id: number
  slug: string
  title: string
  category: string
  is_published: boolean
  version: number
  updated_at: string | null
}

interface DocumentFull {
  id: number
  slug: string
  title: string
  content: string
  category: string
  is_published: boolean
  version: number
  meta: Record<string, string> | null
  created_at: string
  updated_at: string | null
}

export default function DocumentsPage() {
  const [docs, setDocs] = useState<DocumentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<DocumentFull | null>(null)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ slug: '', title: '', content: '', category: 'legal', is_published: false })
  const [preview, setPreview] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const loadDocs = () => {
    setLoading(true)
    api.get<DocumentItem[]>('/admin/documents')
      .then((data) => setDocs(data))
      .catch(() => setError('Ошибка загрузки документов'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { loadDocs() }, [])

  const startCreate = () => {
    setCreating(true)
    setEditing(null)
    setForm({ slug: '', title: '', content: '', category: 'legal', is_published: false })
    setPreview(false)
  }

  const startEdit = (doc: DocumentItem) => {
    setCreating(false)
    setPreview(false)
    api.get<DocumentFull>(`/admin/documents/${doc.id}`)
      .then((data) => {
        setEditing(data)
        setForm({ slug: data.slug, title: data.title, content: data.content, category: data.category, is_published: data.is_published })
      })
      .catch(() => setError('Ошибка загрузки документа'))
  }

  const handleSave = async () => {
    setSaving(true)
    setError('')
    try {
      if (creating) {
        await api.post('/admin/documents', form)
      } else if (editing) {
        await api.put(`/admin/documents/${editing.id}`, form)
      }
      setCreating(false)
      setEditing(null)
      loadDocs()
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Ошибка сохранения')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (doc: DocumentItem) => {
    if (!confirm(`Удалить документ "${doc.title}"?`)) return
    try {
      await api.delete(`/admin/documents/${doc.id}`)
      loadDocs()
    } catch {
      setError('Ошибка удаления')
    }
  }

  const cancelEdit = () => {
    setCreating(false)
    setEditing(null)
    setPreview(false)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Документы</h1>
        <button onClick={startCreate} className="btn btn-primary" style={{ padding: '8px 16px', background: 'var(--color-accent)', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}>
          + Новый документ
        </button>
      </div>

      {error && <div style={{ color: 'red', marginBottom: 16 }}>{error}</div>}

      {(creating || editing) && (
        <div style={{ background: 'var(--card-bg)', borderRadius: 8, padding: 20, marginBottom: 20, border: '1px solid var(--border)' }}>
          <h2 className="text-lg font-semibold mb-4">
            {creating ? 'Создание документа' : `Редактирование: ${editing?.title}`}
          </h2>
          <div className="grid gap-4" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <div>
              <label className="block text-sm mb-1">Slug</label>
              <input
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                disabled={!creating}
                className="w-full"
                style={{ padding: '8px 12px', borderRadius: 6, background: 'var(--input-bg, #1a1a2e)', color: 'var(--text-primary)', border: '1px solid var(--border)' }}
              />
            </div>
            <div>
              <label className="block text-sm mb-1">Заголовок</label>
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full"
                style={{ padding: '8px 12px', borderRadius: 6, background: 'var(--input-bg, #1a1a2e)', color: 'var(--text-primary)', border: '1px solid var(--border)' }}
              />
            </div>
            <div>
              <label className="block text-sm mb-1">Категория</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                style={{ padding: '8px 12px', borderRadius: 6, background: 'var(--input-bg, #1a1a2e)', color: 'var(--text-primary)', border: '1px solid var(--border)' }}
              >
                <option value="legal">legal</option>
                <option value="info">info</option>
                <option value="blog">blog</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_published}
                  onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
                />
                <span>Опубликован</span>
              </label>
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-center justify-between mb-1">
              <label className="block text-sm">Содержание (Markdown)</label>
              <button
                onClick={() => setPreview(!preview)}
                className="text-sm"
                style={{ color: 'var(--color-accent)', background: 'none', border: 'none', cursor: 'pointer' }}
              >
                {preview ? '✏️ Редактор' : '👁 Превью'}
              </button>
            </div>
            {preview ? (
              <div
                className="markdown-preview"
                style={{ background: 'var(--input-bg, #1a1a2e)', padding: 16, borderRadius: 6, minHeight: 300, border: '1px solid var(--border)', whiteSpace: 'pre-wrap' }}
              >
                {form.content}
              </div>
            ) : (
              <textarea
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                rows={16}
                className="w-full"
                style={{ padding: '12px', borderRadius: 6, background: 'var(--input-bg, #1a1a2e)', color: 'var(--text-primary)', border: '1px solid var(--border)', fontFamily: 'monospace', fontSize: 14 }}
              />
            )}
          </div>
          <div className="flex gap-2 mt-4">
            <button onClick={handleSave} disabled={saving} className="btn btn-primary" style={{ padding: '8px 20px', background: 'var(--color-accent)', color: '#fff', border: 'none', borderRadius: 6, cursor: saving ? 'wait' : 'pointer' }}>
              {saving ? 'Сохранение...' : 'Сохранить'}
            </button>
            <button onClick={cancelEdit} className="btn" style={{ padding: '8px 20px', background: 'transparent', color: 'var(--text-primary)', border: '1px solid var(--border)', borderRadius: 6, cursor: 'pointer' }}>
              Отмена
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <p>Загрузка...</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid var(--border)' }}>
              <th style={{ textAlign: 'left', padding: '8px 12px' }}>Slug</th>
              <th style={{ textAlign: 'left', padding: '8px 12px' }}>Заголовок</th>
              <th style={{ textAlign: 'left', padding: '8px 12px' }}>Категория</th>
              <th style={{ textAlign: 'center', padding: '8px 12px' }}>Статус</th>
              <th style={{ textAlign: 'center', padding: '8px 12px' }}>Версия</th>
              <th style={{ textAlign: 'right', padding: '8px 12px' }}>Действия</th>
            </tr>
          </thead>
          <tbody>
            {docs.map((doc) => (
              <tr key={doc.id} style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '8px 12px', fontFamily: 'monospace' }}>{doc.slug}</td>
                <td style={{ padding: '8px 12px' }}>{doc.title}</td>
                <td style={{ padding: '8px 12px' }}>{doc.category}</td>
                <td style={{ textAlign: 'center', padding: '8px 12px' }}>
                  <span style={{
                    padding: '2px 8px',
                    borderRadius: 4,
                    fontSize: 12,
                    background: doc.is_published ? 'rgba(76,175,80,0.2)' : 'rgba(255,152,0,0.2)',
                    color: doc.is_published ? '#4caf50' : '#ff9800',
                  }}>
                    {doc.is_published ? 'Опубликован' : 'Черновик'}
                  </span>
                </td>
                <td style={{ textAlign: 'center', padding: '8px 12px' }}>v{doc.version}</td>
                <td style={{ textAlign: 'right', padding: '8px 12px' }}>
                  <button onClick={() => startEdit(doc)} style={{ marginRight: 8, background: 'none', border: 'none', color: 'var(--color-accent)', cursor: 'pointer' }}>✏️</button>
                  <button onClick={() => handleDelete(doc)} style={{ background: 'none', border: 'none', color: '#ef5350', cursor: 'pointer' }}>🗑</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}