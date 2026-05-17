import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import type { BlogPostResponse, CoverType } from '../../types'

const COVER_TYPES: { value: CoverType; label: string }[] = [
  { value: 'none', label: 'Без обложки' },
  { value: 'image', label: '🖼 Изображение' },
  { value: 'canvas', label: '🎨 Canvas-эффект' },
  { value: 'miniapp', label: '⚡ Мини-приложение' },
]

const CATEGORIES = [
  { value: 'general', label: 'Общее' },
  { value: 'tech', label: 'Технологии' },
  { value: 'design', label: 'Дизайн' },
  { value: 'business', label: 'Бизнес' },
  { value: 'tutorial', label: 'Руководство' },
]

export default function BlogEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const isNew = id === undefined

  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState(false)

  const [form, setForm] = useState({
    slug: '',
    title: '',
    subtitle: '',
    content: '',
    cover_type: 'none' as CoverType,
    cover_value: '',
    cover_title: '',
    excerpt: '',
    category: 'general',
    tags: '',
    is_published: false,
  })

  useEffect(() => {
    if (!isNew && id) {
      api.get<BlogPostResponse>(`/admin/blog/${id}`)
        .then((data) => {
          setForm({
            slug: data.slug,
            title: data.title,
            subtitle: data.subtitle || '',
            content: data.content,
            cover_type: data.cover_type,
            cover_value: data.cover_value || '',
            cover_title: data.cover_title || '',
            excerpt: data.excerpt || '',
            category: data.category,
            tags: data.tags ? data.tags.join(', ') : '',
            is_published: data.is_published,
          })
        })
        .catch(() => setError('Ошибка загрузки статьи'))
        .finally(() => setLoading(false))
    }
  }, [id, isNew])

  const handleSave = async () => {
    setSaving(true)
    setError('')

    const payload = {
      slug: form.slug,
      title: form.title,
      subtitle: form.subtitle || null,
      content: form.content,
      cover_type: form.cover_type,
      cover_value: form.cover_value || null,
      cover_title: form.cover_title || null,
      excerpt: form.excerpt || null,
      category: form.category,
      tags: form.tags ? form.tags.split(',').map((t) => t.trim()).filter(Boolean) : null,
      is_published: form.is_published,
    }

    try {
      if (isNew) {
        await api.post('/admin/blog', payload)
      } else if (id) {
        await api.put(`/admin/blog/${id}`, payload)
      }
      navigate('/admin/blog')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка сохранения')
    } finally {
      setSaving(false)
    }
  }

  const inputStyle: React.CSSProperties = {
    padding: '8px 12px',
    borderRadius: 6,
    background: 'var(--bg-tertiary, #1a1a2e)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-color)',
    width: '100%',
    boxSizing: 'border-box',
  }

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: 'var(--font-size-sm)',
    marginBottom: 'var(--space-1)',
    color: 'var(--text-secondary)',
  }

  if (loading) return <div>Загрузка...</div>

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-6)' }}>
        <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)', margin: 0 }}>
          {isNew ? 'Новая статья' : `Редактирование: ${form.title}`}
        </h1>
        <button
          onClick={() => navigate('/admin/blog')}
          style={{ background: 'transparent', border: '1px solid var(--border-color)', color: 'var(--text-primary)', padding: '8px 16px', borderRadius: 6, cursor: 'pointer' }}
        >
          ← Назад
        </button>
      </div>

      {error && <div style={{ color: 'var(--color-danger)', marginBottom: 16 }}>{error}</div>}

      <div style={{ background: 'var(--bg-secondary)', borderRadius: 8, padding: 20, border: '1px solid var(--border-color)' }}>
        {/* Slug + Title row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 16, marginBottom: 16 }}>
          <div>
            <label style={labelStyle}>Slug</label>
            <input
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              disabled={!isNew}
              style={{ ...inputStyle, opacity: isNew ? 1 : 0.6 }}
              placeholder="my-article"
            />
          </div>
          <div>
            <label style={labelStyle}>Заголовок</label>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              style={inputStyle}
              placeholder="Заголовок статьи"
            />
          </div>
        </div>

        {/* Subtitle */}
        <div style={{ marginBottom: 16 }}>
          <label style={labelStyle}>Подзаголовок</label>
          <input
            value={form.subtitle}
            onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
            style={inputStyle}
            placeholder="Краткое описание под заголовком"
          />
        </div>

        {/* Excerpt */}
        <div style={{ marginBottom: 16 }}>
          <label style={labelStyle}>Отрывок (excerpt) — для карточки в списке статей</label>
          <textarea
            value={form.excerpt}
            onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
            style={{ ...inputStyle, minHeight: 60, resize: 'vertical' }}
            maxLength={500}
            placeholder="Краткое описание (до 500 символов)"
          />
        </div>

        {/* Cover type + value */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr 1fr', gap: 16, marginBottom: 16 }}>
          <div>
            <label style={labelStyle}>Тип обложки</label>
            <select
              value={form.cover_type}
              onChange={(e) => setForm({ ...form, cover_type: e.target.value as CoverType })}
              style={inputStyle}
            >
              {COVER_TYPES.map((ct) => (
                <option key={ct.value} value={ct.value}>{ct.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>
              {form.cover_type === 'image' ? 'Путь к изображению' : form.cover_type === 'canvas' ? 'Имя canvas-эффекта' : form.cover_type === 'miniapp' ? 'URL мини-приложения' : 'Значение обложки'}
            </label>
            <input
              value={form.cover_value}
              onChange={(e) => setForm({ ...form, cover_value: e.target.value })}
              style={inputStyle}
              disabled={form.cover_type === 'none'}
              placeholder={
                form.cover_type === 'image' ? '/uploads/covers/my-cover.jpg' :
                form.cover_type === 'canvas' ? 'canvas_1' :
                form.cover_type === 'miniapp' ? '/portfolio/mini_app/calc.html' : ''
              }
            />
          </div>
          <div>
            <label style={labelStyle}>Заголовок обложки</label>
            <input
              value={form.cover_title}
              onChange={(e) => setForm({ ...form, cover_title: e.target.value })}
              style={inputStyle}
              disabled={form.cover_type === 'none'}
              placeholder="Текст поверх обложки"
            />
          </div>
        </div>

        {/* Category + Tags */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 16, marginBottom: 16 }}>
          <div>
            <label style={labelStyle}>Категория</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              style={inputStyle}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>{cat.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Теги (через запятую)</label>
            <input
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              style={inputStyle}
              placeholder="typescript, react, дизайн"
            />
          </div>
        </div>

        {/* Published */}
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={form.is_published}
              onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
            />
            <span>Опубликован</span>
          </label>
        </div>

        {/* Content (Markdown) */}
        <div style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <label style={labelStyle}>Содержание (Markdown)</label>
            <button
              onClick={() => setPreview(!preview)}
              style={{ background: 'none', border: 'none', color: 'var(--accent)', cursor: 'pointer', fontSize: 14 }}
            >
              {preview ? '✏️ Редактор' : '👁 Превью'}
            </button>
          </div>
          {preview ? (
            <div
              style={{
                background: 'var(--bg-tertiary, #1a1a2e)',
                padding: 16,
                borderRadius: 6,
                minHeight: 300,
                border: '1px solid var(--border-color)',
                whiteSpace: 'pre-wrap',
                lineHeight: 1.6,
              }}
            >
              {form.content || 'Пустой контент...'}
            </div>
          ) : (
            <textarea
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              rows={20}
              style={{ ...inputStyle, fontFamily: 'monospace', fontSize: 14, minHeight: 400 }}
              placeholder="# Заголовок статьи\n\nТекст статьи в Markdown..."
            />
          )}
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={handleSave}
            disabled={saving || !form.slug || !form.title}
            style={{
              padding: '8px 20px',
              background: 'var(--accent)',
              color: '#fff',
              border: 'none',
              borderRadius: 6,
              cursor: saving ? 'wait' : 'pointer',
              opacity: saving || !form.slug || !form.title ? 0.6 : 1,
            }}
          >
            {saving ? 'Сохранение...' : isNew ? 'Создать' : 'Сохранить'}
          </button>
          <button
            onClick={() => navigate('/admin/blog')}
            style={{
              padding: '8px 20px',
              background: 'transparent',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-color)',
              borderRadius: 6,
              cursor: 'pointer',
            }}
          >
            Отмена
          </button>
        </div>
      </div>
    </div>
  )
}