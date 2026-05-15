import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { User } from '../../types'
import { DeleteIcon } from '../../components/ui/Icons'

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    loadUsers()
  }, [])

  const loadUsers = async () => {
    try {
      const data = await api.get<User[]>('/admin/users')
      setUsers(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки пользователей')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDelete = async (userId: number) => {
    if (!confirm('Вы уверены, что хотите удалить этого пользователя?')) {
      return
    }

    try {
      await api.delete(`/admin/users/${userId}`)
      setUsers(users.filter((user) => user.id !== userId))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка удаления пользователя')
    }
  }

  const getRoleBadgeClass = (role: string) => {
    switch (role) {
      case 'admin':
        return 'badge badge--admin'
      case 'engineer':
        return 'badge badge--engineer'
      default:
        return 'badge badge--user'
    }
  }

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'admin':
        return 'Админ'
      case 'engineer':
        return 'Инженер'
      default:
        return 'Пользователь'
    }
  }

  return (
    <div>
      <div className="mb-8">
        <h1 style={{ fontSize: 'var(--font-size-3xl)', fontWeight: 'var(--font-weight-bold)', margin: 0, marginBottom: 'var(--space-2)' }}>
          Пользователи
        </h1>
        <p className="text-secondary">Управление пользователями системы</p>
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
                <th>Email</th>
                <th>Роль</th>
                <th>Статус</th>
                <th>Дата создания</th>
                <th style={{ textAlign: 'right' }}>Действия</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>{user.id}</td>
                  <td className="font-medium">{user.username}</td>
                  <td className="text-secondary">{user.email}</td>
                  <td>
                    <span className={getRoleBadgeClass(user.role)}>
                      {getRoleLabel(user.role)}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${user.is_active ? 'badge--active' : 'badge--inactive'}`}>
                      {user.is_active ? 'Активен' : 'Неактивен'}
                    </span>
                  </td>
                  <td className="text-secondary">{new Date(user.created_at).toLocaleDateString('ru-RU')}</td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      onClick={() => handleDelete(user.id)}
                      className="btn btn-ghost btn-sm"
                      style={{ color: 'var(--color-danger)' }}
                      title="Удалить"
                    >
                      <DeleteIcon />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {users.length === 0 && (
            <div className="empty-state">
              <div className="empty-state__title">Нет пользователей</div>
              <div className="empty-state__text">Пользователи появятся после регистрации</div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}