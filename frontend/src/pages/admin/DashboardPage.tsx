import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { Stats } from '../../types'
import { UsersIcon, ActivityIcon } from '../../components/ui/Icons'

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    loadStats()
  }, [])

  const loadStats = async () => {
    try {
      const data = await api.get<Stats>('/admin/stats')
      setStats(data)
    } catch (error) {
      console.error('Failed to load stats:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const statCards = [
    {
      title: 'Всего пользователей',
      value: stats?.total_users || 0,
      icon: UsersIcon,
      color: 'var(--accent)',
    },
    {
      title: 'Активных пользователей',
      value: stats?.active_users || 0,
      icon: UsersIcon,
      color: 'var(--color-success)',
    },
    {
      title: 'Записей в логах',
      value: stats?.total_activity_logs || 0,
      icon: ActivityIcon,
      color: 'var(--color-warning)',
    },
  ]

  return (
    <div>
      <div className="mb-8">
        <h1 style={{ fontSize: 'var(--font-size-3xl)', fontWeight: 'var(--font-weight-bold)', margin: 0, marginBottom: 'var(--space-2)' }}>
          Дашборд
        </h1>
        <p className="text-secondary">Обзор системы</p>
      </div>

      {isLoading ? (
        <div className="loading">
          <div className="loading__text">Загрузка...</div>
        </div>
      ) : (
        <div className="stats-grid">
          {statCards.map((card) => (
            <div key={card.title} className="stat-card">
              <div className="flex items-center gap-4">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '48px',
                    height: '48px',
                    borderRadius: 'var(--border-radius-lg)',
                    backgroundColor: `color-mix(in srgb, ${card.color} 15%, transparent)`,
                    color: card.color,
                  }}
                >
                  <card.icon />
                </div>
                <div>
                  <div className="stat-card__label">{card.title}</div>
                  <div className="stat-card__value">{card.value}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="card mt-6">
        <h2 className="card__title" style={{ marginBottom: 'var(--space-4)' }}>
          Добро пожаловать в Metadan CMS
        </h2>
        <p className="text-secondary" style={{ lineHeight: 1.6 }}>
          Это админ-панель для управления системой. Используйте навигацию слева для доступа к различным разделам.
        </p>
      </div>
    </div>
  )
}