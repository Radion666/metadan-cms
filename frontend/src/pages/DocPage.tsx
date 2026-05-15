import { useEffect, useState, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import { api } from '../lib/api'

interface DocData {
  slug: string
  title: string
  html: string
  meta?: Record<string, string>
  updated_at: string
}

interface DocListItem {
  id: number
  slug: string
  title: string
  category: string
}

export default function DocPage() {
  const { slug } = useParams<{ slug: string }>()
  const [doc, setDoc] = useState<DocData | null>(null)
  const [docs, setDocs] = useState<DocListItem[]>([])
  const [headings, setHeadings] = useState<{ id: string; text: string; level: number }[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const contentRef = useRef<HTMLDivElement>(null)

  // Load CSS for document page
  useEffect(() => {
    const cssFiles = ['/style/fonts.css', '/style/main.css', '/style/documents.css']
    const linkElements: HTMLLinkElement[] = []
    cssFiles.forEach((href) => {
      const link = document.createElement('link')
      link.rel = 'stylesheet'
      link.href = href
      document.head.appendChild(link)
      linkElements.push(link)
    })
    return () => { linkElements.forEach((el) => el.remove()) }
  }, [])

  useEffect(() => {
    api.get<DocListItem[]>('/documents').then((res) => setDocs(res)).catch(() => {})
  }, [])

  useEffect(() => {
    if (!slug) { setError('Документ не указан'); setLoading(false); return }

    setLoading(true)
    setError('')
    api.get<DocData>(`/documents/${slug}/rendered`)
      .then((data) => {
        setDoc(data)
        document.title = `${data.title} | Metadan.ru`
      })
      .catch(() => setError(`Документ "${slug}" не найден.`))
      .finally(() => setLoading(false))
  }, [slug])

  useEffect(() => {
    if (!doc?.html || !contentRef.current) return

    // Add IDs to headings
    const container = contentRef.current
    const hTags = container.querySelectorAll('h1, h2, h3, h4, h5, h6')
    const newHeadings: { id: string; text: string; level: number }[] = []

    hTags.forEach((h, i) => {
      if (!h.id) {
        const text = h.textContent?.trim() || ''
        let id = text.toLowerCase().replace(/[^a-zа-яё0-9\s]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-')
        if (!id) id = `heading-${i}`
        h.id = id
      }
      newHeadings.push({
        id: h.id,
        text: h.textContent?.trim() || '',
        level: parseInt(h.tagName[1]),
      })
    })

    setHeadings(newHeadings)

    // Intersection observer for active TOC
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id
            container.querySelectorAll('.toc-link').forEach((link) => {
              link.classList.toggle('active', link.getAttribute('href') === `#${id}`)
            })
          }
        })
      },
      { threshold: 0.5, rootMargin: '0px 0px -20% 0px' }
    )
    hTags.forEach((h) => observer.observe(h))

    return () => observer.disconnect()
  }, [doc])

  return (
    <div className="document-page theme-light" style={{ minHeight: '100vh' }}>
      <header className="header flex items-center">
        <div className="w-1/3">
          <div className="logo">
            <Link to="/"><img src="/svg/logo_vertical_dark1.svg" alt="METADAN" width={62} height={37} /></Link>
          </div>
        </div>
        <div className="w-1/3 text-center">
          <h6 className="header-title text-[12px]">КОНСТРУКТОРСКОЕ БЮРО</h6>
        </div>
        <div className="w-1/3 flex justify-end">
          <Link to="/" className="btn btn-sys">НА ГЛАВНУЮ</Link>
        </div>
      </header>

      <div className="document-layout">
        <aside className="doc-sidebar-left">
          <nav className="doc-nav">
            <h3 className="doc-nav-title">Документы</h3>
            <ul className="doc-nav-list">
              {docs.map((d) => (
                <li key={d.slug}>
                  <Link
                    to={`/docs/${d.slug}`}
                    className={`doc-nav-link${d.slug === slug ? ' active' : ''}`}
                  >
                    {d.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <main className="document-container">
          {loading && <div className="loading">Загрузка документа...</div>}
          {error && <div style={{ color: 'red', padding: 20 }}>{error}</div>}
          {doc && (
            <div ref={contentRef} dangerouslySetInnerHTML={{ __html: doc.html }} />
          )}
        </main>

        <aside className="doc-sidebar-right">
          <div className="doc-toc">
            <ul className="doc-toc-list">
              {headings.length === 0 && <li>Нет заголовков</li>}
              {headings.map((h) => (
                <li key={h.id}>
                  <a
                    href={`#${h.id}`}
                    className={`toc-link level-${h.level}`}
                    onClick={(e) => {
                      e.preventDefault()
                      document.getElementById(h.id)?.scrollIntoView({ behavior: 'smooth' })
                    }}
                  >
                    {h.text}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>

      <footer className="footer flex items-center">
        <div className="w-1/2 flex gap-4"></div>
        <div className="w-1/2 flex justify-end">
          <span>© {new Date().getFullYear()} LLC Corvin Group</span>
        </div>
      </footer>
    </div>
  )
}