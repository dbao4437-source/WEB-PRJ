import { Link, Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function ProtectedRoute({ roles, children }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) {
    return (
      <div className="student-dashboard">
        <main className="student-container">
          <section className="admin-panel forbidden-panel">
            <span className="banner-tag">Lỗi 403</span>
            <h1>Bạn không có quyền truy cập</h1>
            <p>Tài khoản hiện tại không được phép truy cập trang này.</p>
            <Link className="btn-primary-custom forbidden-home-btn" to="/">
              Về trang chủ
            </Link>
          </section>
        </main>
      </div>
    )
  }
  return children || <Outlet />
}
