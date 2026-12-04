import { useEffect, useRef, useState } from 'react'
import { createBrowserRouter, Link, Navigate, RouterProvider, useLocation, useNavigate, useParams } from 'react-router-dom'
import type { ReactNode } from 'react'
import { CalendarDays, ChevronDown, LayoutDashboard, LogOut, Search, Settings, UserRound } from 'lucide-react'
import './App.css'
import Login from './login'
import Register from './register'
import StudentDashboard from './StudentDashboard'
import TutorDashboard from './TutorDashboard'
import AdminDashboard from './AdminDashboard'
import TuitionPayment from './features/enrollments/pages/TuitionPayment'
import BookingManager from './components/BookingManager'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import { AuthProvider, useAuth } from './context/AuthContext.jsx'
import TutorList from './pages/TutorList.jsx'
import TutorProfile from './pages/TutorProfile.jsx'
import TutorSchedule from './pages/TutorSchedule.jsx'
import StudentAccount from './pages/StudentAccount.jsx'
import AdminTutors from './pages/AdminTutors.jsx'
import { avatarUrl } from './utils/avatarUrl.js'

type MenuItem = { to: string; label: string; icon: 'user' | 'calendar' | 'settings' }

const MENU_BY_ROLE: Record<string, MenuItem[]> = {
  student: [{ to: '/account', label: 'Tài khoản của tôi', icon: 'user' }],
  tutor: [
    { to: '/tutor/schedule', label: 'Lịch rảnh', icon: 'calendar' },
  ],
  admin: [{ to: '/admin/tutors', label: 'Quản trị gia sư', icon: 'settings' }],
}

const ROLE_LABELS: Record<string, string> = {
  admin: 'Quản trị viên',
  tutor: 'Gia sư',
  student: 'Học viên',
}

function MenuIcon({ icon }: { icon: MenuItem['icon'] }) {
  if (icon === 'calendar') return <CalendarDays size={15} />
  if (icon === 'settings') return <Settings size={15} />
  return <UserRound size={15} />
}

function Workspace({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const role = user?.role || ''
  const menuItems = MENU_BY_ROLE[role] || []

  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [])

  const handleLogout = () => {
    setMenuOpen(false)
    logout()
    navigate('/login')
  }

  return (
    <div className="student-dashboard">
      <header className="student-header">
        <Link to="/" className="student-brand">
          <span className="student-logo-box">T</span>
          <span>
            <b className="student-brand-title">
              Tutor<span>Center</span>
            </b>
            <small className="student-brand-subtitle">Hệ thống học tập thông minh</small>
          </span>
        </Link>

        <nav className="student-nav-links">
          <Link className="nav-link-item" to="/">
            <LayoutDashboard size={15} /> Trang chủ
          </Link>
          <Link className={`nav-link-item ${location.pathname.startsWith('/tutors') ? 'active' : ''}`} to="/tutors">
            <Search size={15} /> Tìm kiếm gia sư
          </Link>
          {user && (
            <Link className={`nav-link-item ${location.pathname === '/bookings' ? 'active' : ''}`} to="/bookings">
              <CalendarDays size={15} /> Yêu cầu & lịch
            </Link>
          )}
          {role === 'tutor' && (
            <Link className={`nav-link-item ${location.pathname === '/tutor/schedule' ? 'active' : ''}`} to="/tutor/schedule">
              <CalendarDays size={15} /> Lịch rảnh
            </Link>
          )}
          {role === 'admin' && (
            <Link className={`nav-link-item ${location.pathname === '/admin/tutors' ? 'active' : ''}`} to="/admin/tutors">
              <Settings size={15} /> Quản trị gia sư
            </Link>
          )}
        </nav>

        <div className="student-header-actions">
          {user ? (
            <div className="account-menu" ref={menuRef}>
              <button
                className="account-menu-trigger"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                onClick={() => setMenuOpen(open => !open)}
              >
                {user.avatar ? (
                  <img src={avatarUrl(user.avatar)} alt="" />
                ) : (
                  <span className="account-initial">{user.name?.charAt(0) || 'T'}</span>
                )}
                <span className="account-trigger-copy">
                  <strong>{user.name}</strong>
                  <small>{ROLE_LABELS[role] || 'Tài khoản'}</small>
                </span>
                <ChevronDown size={15} />
              </button>
              {menuOpen && (
                <div className="account-menu-popover" role="menu">
                  {menuItems.map(item => (
                    <Link
                      key={item.to}
                      role="menuitem"
                      to={item.to}
                      onClick={() => setMenuOpen(false)}
                    >
                      <MenuIcon icon={item.icon} />
                      {item.label}
                    </Link>
                  ))}
                  <button role="menuitem" onClick={handleLogout}>
                    <LogOut size={15} />
                    Đăng xuất
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link className="logout-btn" to="/login">
              Đăng nhập
            </Link>
          )}
        </div>
      </header>
      <main className="student-container">{children}</main>
    </div>
  )
}

function Home() {
  const navigate = useNavigate()
  const { user, token, logout } = useAuth()
  const activeToken = token || localStorage.getItem('token')
  const role = user?.role || localStorage.getItem('role')

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  if (activeToken && role === 'student') {
    return <StudentDashboard />
  }
  if (activeToken && role === 'tutor') {
    return <TutorDashboard />
  }
  if (activeToken && role === 'admin') {
    return <AdminDashboard />
  }

  return (
    <div className="login-container">
      <div className="login-card" style={{ maxWidth: '900px', padding: '48px', display: 'block' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '40px', height: '40px', backgroundColor: '#fef08a', color: '#ca8a04', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', fontWeight: 'bold' }}>
              T
            </div>
            <span style={{ fontWeight: '700', fontSize: '20px', color: '#713f12' }}>TutorCenter</span>
          </div>

          {activeToken ? (
            <button onClick={handleLogout} style={{ padding: '8px 16px', backgroundColor: '#fee2e2', color: '#dc2626', borderRadius: '8px', border: 'none', fontWeight: 600, cursor: 'pointer', fontSize: '13px' }}>
              Đăng xuất
            </button>
          ) : (
            <div style={{ display: 'flex', gap: '12px' }}>
              <Link to="/tutors" style={{ padding: '8px 16px', backgroundColor: '#fffbeb', color: '#854d0e', border: '1px solid #f3e4b5', borderRadius: '8px', textDecoration: 'none', fontWeight: 600, fontSize: '13px' }}>
                Tìm kiếm gia sư
              </Link>
              <Link to="/login" style={{ padding: '8px 16px', backgroundColor: '#eab308', color: '#fff', borderRadius: '8px', textDecoration: 'none', fontWeight: 600, fontSize: '13px' }}>
                Đăng nhập
              </Link>
              <Link to="/register" style={{ padding: '8px 16px', backgroundColor: '#fef08a', color: '#713f12', borderRadius: '8px', textDecoration: 'none', fontWeight: 600, fontSize: '13px' }}>
                Đăng ký
              </Link>
            </div>
          )}
        </div>

        <div style={{ textAlign: 'center', padding: '20px 0' }}>
          <h1 style={{ color: '#713f12', fontSize: '26px', fontWeight: '800', marginBottom: '12px' }}>
            Nền tảng kết nối gia sư và học tập thông minh
          </h1>
          <p style={{ color: '#4b5563', fontSize: '14px', marginBottom: '24px' }}>
            Vui lòng đăng nhập hoặc đăng ký tài khoản để bắt đầu sử dụng các tính năng của hệ thống.
          </p>
        </div>
      </div>
    </div>
  )
}

function TutorsRoute() {
  const { user, token } = useAuth()
  const activeToken = token || localStorage.getItem('token')
  const role = user?.role || localStorage.getItem('role')
  if (activeToken && role === 'student') {
    return <Navigate replace to="/?tab=tutors" />
  }
  return (
    <Workspace>
      <TutorList />
    </Workspace>
  )
}

function TutorProfileRoute() {
  const { id } = useParams()
  const { user, token } = useAuth()
  const activeToken = token || localStorage.getItem('token')
  const role = user?.role || localStorage.getItem('role')
  if (activeToken && role === 'student') {
    return <StudentDashboard viewingTutorId={id || ''} />
  }
  return (
    <Workspace>
      <TutorProfile />
    </Workspace>
  )
}

function RoleRedirect() {
  return <Navigate replace to="/" />
}

const router = createBrowserRouter([
  { path: '/', element: <Home /> },
  { path: '/tutors', element: <TutorsRoute /> },
  { path: '/tutors/:id', element: <TutorProfileRoute /> },
  { path: '/login', element: <Login /> },
  { path: '/register', element: <Register /> },
  {
    path: '/account',
    element: (
      <ProtectedRoute roles={['student']}>
        <Workspace><StudentAccount /></Workspace>
      </ProtectedRoute>
    ),
  },
  {
    path: '/tutor/schedule',
    element: (
      <ProtectedRoute roles={['tutor']}>
        <Workspace><TutorSchedule /></Workspace>
      </ProtectedRoute>
    ),
  },
  {
    path: '/tutor/account',
    element: (
      <ProtectedRoute roles={['tutor']}>
        <Navigate replace to="/?tab=profile" />
      </ProtectedRoute>
    ),
  },
  {
    path: '/admin/tutors',
    element: (
      <ProtectedRoute roles={['admin']}>
        <Workspace><AdminTutors /></Workspace>
      </ProtectedRoute>
    ),
  },
  { path: '/bookings', element: <Workspace><BookingManager /></Workspace> },
  { path: '/payment/:enrollmentId', element: <TuitionPayment /> },
  { path: '/payment/test/:enrollmentId', element: <TuitionPayment /> },
  { path: '*', element: <RoleRedirect /> },
])

export default function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  )
}
