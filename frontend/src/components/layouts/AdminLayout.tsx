import { useState } from 'react'
import { Outlet, Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { 
  DashboardIcon, 
  UsersIcon, 
  ActivityIcon, 
  LogoutIcon,
  MenuIcon,
  CloseIcon,
  ExternalLinkIcon,
  DocumentIcon,
  BlogIcon
} from '../ui/Icons'

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { user, logout } = useAuth()
  const location = useLocation()

  const navigation = [
    { name: 'Дашборд', href: '/admin/dashboard', icon: DashboardIcon },
    { name: 'Блог', href: '/admin/blog', icon: BlogIcon },
    { name: 'Документы', href: '/admin/documents', icon: DocumentIcon },
    { name: 'Пользователи', href: '/admin/users', icon: UsersIcon },
    { name: 'Логи активности', href: '/admin/activity-logs', icon: ActivityIcon },
  ]

  const isActive = (href: string) => location.pathname === href

  return (
    <div className="admin-layout">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div 
          className="admin-layout__overlay"
          onClick={() => setSidebarOpen(false)} 
        />
      )}

      {/* Sidebar */}
      <aside className={`admin-sidebar${sidebarOpen ? ' admin-sidebar--open' : ''}`}>
        {/* Logo */}
        <div className="admin-sidebar__logo">
          <h1>Metadan CMS</h1>
        </div>

        {/* Navigation */}
        <nav className="admin-sidebar__nav">
          <ul>
            {navigation.map((item) => (
              <li key={item.name}>
                <Link
                  to={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`admin-sidebar__link${isActive(item.href) ? ' admin-sidebar__link--active' : ''}`}
                >
                  <item.icon />
                  <span>{item.name}</span>
                </Link>
              </li>
            ))}
            <li>
              <Link
                to="/"
                className="admin-sidebar__link"
              >
                <ExternalLinkIcon />
                <span>На сайт</span>
              </Link>
            </li>
          </ul>
        </nav>

        {/* User info */}
        <div className="admin-sidebar__user">
          <div className="admin-sidebar__user-info">
            <div className="admin-sidebar__username">{user?.username}</div>
            <div className="admin-sidebar__email">{user?.email}</div>
          </div>
          <button onClick={logout} className="admin-sidebar__logout">
            <LogoutIcon />
            <span>Выйти</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="admin-main">
        {/* Header */}
        <header className="admin-header">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="btn btn-ghost btn-sm"
            style={{ border: 'none', padding: 'var(--space-2)' }}
          >
            {sidebarOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
          <div className="admin-header__title">Админ-панель</div>
        </header>

        {/* Page content */}
        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}