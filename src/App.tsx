import { useEffect, useRef, useState } from 'react'
import { createBrowserRouter, Link, Navigate, RouterProvider, useNavigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { CalendarDays, ChevronDown, LogOut, Search, Settings, UserRound } from 'lucide-react'
import Login from './login'
import Register from './register'
import BookingManager from './components/BookingManager'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import { AuthProvider, useAuth } from './context/AuthContext.jsx'
import TutorList from './pages/TutorList.jsx'
import TutorProfile from './pages/TutorProfile.jsx'
import TutorSchedule from './pages/TutorSchedule.jsx'
import TutorAccount from './pages/TutorAccount.jsx'
import StudentAccount from './pages/StudentAccount.jsx'
import AdminTutors from './pages/AdminTutors.jsx'
import { avatarUrl } from './utils/avatarUrl.js'
import './App.css'

type MenuItem = { to: string; label: string; icon: 'user' | 'calendar' | 'settings' }

const MENU_BY_ROLE: Record<string, MenuItem[]> = {
  student: [{ to: '/account', label: 'Tài khoản của tôi', icon: 'user' }],
  tutor: [
    { to: '/tutor/account', label: 'Tài khoản của tôi', icon: 'user' },
    { to: '/tutor/schedule', label: 'Lịch rảnh', icon: 'calendar' },
  ],
  admin: [{ to: '/admin/tutors', label: 'Quản trị', icon: 'settings' }],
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
          <Link className="nav-link-item" to="/tutors">
            <Search size={15} /> Tìm gia sư
          </Link>
          {user && (
            <Link className="nav-link-item" to="/bookings">
              <CalendarDays size={15} /> Yêu cầu & lịch
            </Link>
          )}
          {role === 'tutor' && (
            <Link className="nav-link-item" to="/tutor/schedule">
              <CalendarDays size={15} /> Lịch rảnh
            </Link>
          )}
          {role === 'admin' && (
            <Link className="nav-link-item" to="/admin/tutors">
              <Settings size={15} /> Quản trị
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
  return (
    <div className="login-container">
      <section className="login-card">
        <div className="login-left">
          <h1>
            Kết nối học viên với <span>gia sư phù hợp</span>
          </h1>
          <p>Tìm kiếm gia sư theo môn học, khung giờ và ngân sách.</p>
        </div>
        <div className="login-right">
          <h2>Bắt đầu học tập</h2>
          <p className="tc-home-copy">Đăng nhập để quản lý hoặc tiếp tục xem hồ sơ gia sư.</p>
          <Link className="btn-primary-custom" to="/login">
            Đăng nhập
          </Link>
          <Link className="btn-outline-custom tc-home-button" to="/tutors">
            Tiếp tục xem gia sư
          </Link>
        </div>
      </section>
    </div>
  )
}

function RoleRedirect() {
  const { user } = useAuth()
  return (
    <Navigate
      replace
      to={user?.role === 'admin' ? '/admin/tutors' : user?.role === 'tutor' ? '/tutor/schedule' : '/tutors'}
    />
  )
}

const router = createBrowserRouter([
  { path: '/', element: <Home /> },
  { path: '/tutors', element: <Workspace><TutorList /></Workspace> },
  { path: '/tutors/:id', element: <Workspace><TutorProfile /></Workspace> },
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
        <Workspace><TutorAccount /></Workspace>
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
  { path: '*', element: <RoleRedirect /> },
])

export default function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  )
}
