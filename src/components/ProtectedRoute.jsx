import { useEffect } from 'react';
import { Link, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ roles, children }) {
  const { user, token, syncFromStorage } = useAuth();
  const storedToken = token || localStorage.getItem('token');
  const effectiveRole = user?.role || localStorage.getItem('role') || '';

  useEffect(() => {
    if (storedToken && !user) {
      syncFromStorage();
    }
  }, [storedToken, user, syncFromStorage]);

  if (!storedToken || !effectiveRole) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(effectiveRole)) {
    return (
      <div className="student-dashboard">
        <main className="student-container">
          <section
            style={{
              maxWidth: '540px',
              margin: '48px auto',
              textAlign: 'center',
              padding: '34px 24px',
              background: '#fff',
              border: '1px solid #f3e4b5',
              borderRadius: '14px',
            }}
          >
            <span className="banner-tag">Lỗi 403</span>
            <h1 style={{ margin: '12px 0 8px', fontSize: '24px', color: '#3d2b0f' }}>
              Bạn không có quyền truy cập
            </h1>
            <p style={{ margin: '0 0 22px', color: '#713f12', fontSize: '14px' }}>
              Tài khoản hiện tại không được phép truy cập trang này.
            </p>
            <Link className="btn-primary-custom" style={{ display: 'inline-flex', width: 'auto', minWidth: '160px', justifyContent: 'center', textDecoration: 'none' }} to="/">
              Về trang chủ
            </Link>
          </section>
        </main>
      </div>
    );
  }

  return children || <Outlet />;
}
