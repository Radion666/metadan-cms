import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { ActivityLog } from '../../types'

export default function ActivityLogsPage() {
  const [logs, setLogs] = useState<ActivityLog[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    loadLogs()
  }, [])

  const loadLogs = async () => {
    try {
      const data = await api.get<ActivityLog[]>('/admin/activity-logs')
      setLogs(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки логов')
    } finally {
      setIsLoading(false)
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getActionBadgeClass = (action: string) => {
    if (action.includes('login')) return 'badge badge--active'
    if (action.includes('logout')) return 'badge badge--user'
    if (action.includes('delete')) return 'badge badge--inactive'
    if (action.includes('register')) return 'badge badge--engineer'
    return 'badge badge--admin'
  }

  const getActionLabel = (action: string) => {
    switch (action) {
      case 'user_login':
        return 'Вход в систему'
      case 'user_logout':
        return 'Выход из системы'
      case 'user_registered':
        return 'Регистрация'
      default:
        return action
    }
  }

  return (
    <div>
      <div className="mb-8">
        <h1 style={{ fontSize: 'var(--font-size-3xl)', fontWeight: 'var(--font-weight-bold)', margin: 0, marginBottom: 'var(--space-2)' }}>
          Логи активности
        </h1>
        <p className="text-secondary">История действий пользователей</p>
      </div>

      {error && <div className="form-error">{error}</div>}

      {isLoading ? (
        <div className="loading">
          <div className="loading__text">Загрузка...</div>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Пользователь</th>
                <th>Действие</th>
                <th>Детали</th>
                <th>IP адрес</th>
                <th>Дата</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td>{log.id}</td>
                  <td>{log.user_id || '-'}</td>
                  <td>
                    <span className={getActionBadgeClass(log.action)}>
                      {getActionLabel(log.action)}
                    </span>
                  </td>
                  <td className="text-secondary">{log.details || '-'}</td>
                  <td className="text-secondary">{log.ip_address || '-'}</td>
                  <td className="text-secondary">{formatDate(log.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {logs.length === 0 && (
            <div className="empty-state">
              <div className="empty-state__title">Нет записей в логах</div>
              <div className="empty-state__text">Записи появятся после действий пользователей</div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}