import {
  BrowserRouter as Router,
  Routes,
  Route,
  Link,
  useNavigate,
} from "react-router-dom";
import Login from "./login";
import Register from "./register";
import StudentDashboard from "./StudentDashboard"; // Import giao diện học viên vừa tạo
import TutorDashboard from "./TutorDashboard";
import AdminDashboard from "./AdminDashboard";
import TuitionPayment from "./features/enrollments/pages/TuitionPayment";
import "./login.css";
import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { CalendarDays, GraduationCap, LayoutDashboard, Search, User } from "lucide-react";
import AppSidebar, { type SidebarNavItem } from "./components/AppSidebar";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import TutorList from "./pages/TutorList.jsx";
import TutorProfile from "./pages/TutorProfile.jsx";
import TutorSchedule from "./pages/TutorSchedule.jsx";
import { avatarUrl } from "./utils/avatarUrl.js";
import "./StudentDashboard.css";
import "./TutorDashboard.css";

function Home() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    alert("Đã đăng xuất thành công!");
    navigate("/login");
  };

  // Nếu là học viên -> Hiển thị component riêng biệt đã có CSS
  if (token && role === "student") {
    return <StudentDashboard />;
  }
  if (token && role === "tutor") {
    return <TutorDashboard />;
  }
  if (token && role === "admin") {
    return <AdminDashboard />;
  }

  // Các trường hợp chưa đăng nhập hoặc admin
  return (
    <div className="login-container">
      <div
        className="login-card"
        style={{ maxWidth: "900px", padding: "48px", display: "block" }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "32px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                backgroundColor: "#fef08a",
                color: "#ca8a04",
                borderRadius: "12px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "20px",
                fontWeight: "bold",
              }}
            >
              T
            </div>
            <span
              style={{ fontWeight: "700", fontSize: "20px", color: "#713f12" }}
            >
              TutorCenter
            </span>
          </div>

          {token ? (
            <button
              onClick={handleLogout}
              style={{
                padding: "8px 16px",
                backgroundColor: "#fee2e2",
                color: "#dc2626",
                borderRadius: "8px",
                border: "none",
                fontWeight: 600,
                cursor: "pointer",
                fontSize: "13px",
              }}
            >
              Đăng xuất
            </button>
          ) : (
            <div style={{ display: "flex", gap: "12px" }}>
              <Link
                to="/login"
                style={{
                  padding: "8px 16px",
                  backgroundColor: "#eab308",
                  color: "#fff",
                  borderRadius: "8px",
                  textDecoration: "none",
                  fontWeight: 600,
                  fontSize: "13px",
                }}
              >
                Đăng nhập
              </Link>
              <Link
                to="/register"
                style={{
                  padding: "8px 16px",
                  backgroundColor: "#fef08a",
                  color: "#713f12",
                  borderRadius: "8px",
                  textDecoration: "none",
                  fontWeight: 600,
                  fontSize: "13px",
                }}
              >
                Đăng ký
              </Link>
            </div>
          )}
        </div>

        {!token ? (
          <div style={{ textAlign: "center", padding: "20px 0" }}>
            <h1
              style={{
                color: "#713f12",
                fontSize: "26px",
                fontWeight: "800",
                marginBottom: "12px",
              }}
            >
              Tìm gia sư và đăng ký lớp học
            </h1>
            <p
              style={{
                color: "#4b5563",
                fontSize: "14px",
                marginBottom: "24px",
              }}
            >
              Đăng nhập để đặt lịch học hoặc quản lý lớp.
            </p>
          </div>
        ) : role === "tutor" ? (
          <div
            style={{
              backgroundColor: "#f0fdf4",
              padding: "24px",
              borderRadius: "16px",
              border: "1px solid #bbf7d0",
            }}
          >
            <span
              style={{
                backgroundColor: "#dcfce7",
                color: "#166534",
                fontSize: "12px",
                fontWeight: "600",
                padding: "4px 10px",
                borderRadius: "99px",
              }}
            >
              📚 Giao diện Gia sư
            </span>
            <h2
              style={{
                color: "#14532d",
                fontSize: "22px",
                fontWeight: "700",
                margin: "12px 0 8px 0",
              }}
            >
              Xin chào Thầy/Cô gia sư!
            </h2>
            <p
              style={{
                color: "#166534",
                fontSize: "14px",
                marginBottom: "16px",
              }}
            >
              Quản lý lịch dạy, nhận lớp mới và theo dõi thông tin cá nhân của
              bạn tại hệ thống này.
            </p>
          </div>
        ) : role === "admin" ? (
          <div
            style={{
              backgroundColor: "#fdf4f8",
              padding: "24px",
              borderRadius: "16px",
              border: "1px solid #fbcfe8",
            }}
          >
            <span
              style={{
                backgroundColor: "#fce7f3",
                color: "#9d174d",
                fontSize: "12px",
                fontWeight: "600",
                padding: "4px 10px",
                borderRadius: "99px",
              }}
            >
              ⚙️ Giao diện Quản trị viên (Admin)
            </span>
            <h2
              style={{
                color: "#831843",
                fontSize: "22px",
                fontWeight: "700",
                margin: "12px 0 8px 0",
              }}
            >
              Bảng điều khiển Quản trị hệ thống
            </h2>
            <p
              style={{
                color: "#9d174d",
                fontSize: "14px",
                marginBottom: "16px",
              }}
            >
              Kiểm duyệt tài khoản gia sư, quản lý danh sách học viên và thống
              kê dữ liệu toàn bộ trung tâm.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function PublicTutorLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const token = localStorage.getItem("token");
  const role = user?.role || localStorage.getItem("role") || "";
  const displayName = user?.fullName || user?.name || localStorage.getItem("userName") || "Học viên / Khách";
  const isTutorsActive = location.pathname.startsWith("/tutors");
  const isScheduleActive = location.pathname === "/tutor/schedule";

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const publicSidebarItems: SidebarNavItem[] = [
    {
      id: "home",
      label: "Trang chủ",
      icon: LayoutDashboard,
      active: location.pathname === "/",
      onSelect: () => navigate("/"),
    },
    {
      id: "tutors",
      label: "Tìm gia sư",
      icon: Search,
      active: isTutorsActive,
      onSelect: () => navigate("/tutors"),
    },
    ...(token && role === "tutor"
      ? [{
          id: "schedule",
          label: "Lịch rảnh",
          icon: CalendarDays,
          active: isScheduleActive,
          onSelect: () => navigate("/tutor/schedule"),
        }]
      : []),
  ];

  return (
    <div className="student-dashboard tutor-dashboard">
      <AppSidebar
        items={publicSidebarItems}
        onBrandClick={() => navigate("/")}
        showNotifications={false}
        onLogout={token ? handleLogout : undefined}
      />

      <div className="tutor-workspace">
        <header className="tutor-topbar">
          <div className="tutor-topbar-brand">
            <div className="tutor-brand-icon"><GraduationCap size={19} aria-hidden="true" /></div>
            <div><strong>TutorCenter</strong><span>Không gian học viên</span></div>
          </div>
          <div className="tutor-topbar-user">
            {token ? (
              <>
                <span>{displayName}</span>
                <div className="tutor-topbar-avatar">
                  {user?.avatar ? (
                    <img src={avatarUrl(user.avatar)} alt={displayName} />
                  ) : (
                    <User size={17} aria-hidden="true" />
                  )}
                </div>
              </>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Link
                  to="/login"
                  style={{
                    padding: "7px 14px",
                    borderRadius: "8px",
                    background: "#eab308",
                    color: "#fff",
                    fontSize: "12px",
                    fontWeight: 700,
                    textDecoration: "none",
                  }}
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  style={{
                    padding: "7px 14px",
                    borderRadius: "8px",
                    background: "#fef3c7",
                    border: "1px solid #f3e4b5",
                    color: "#713f12",
                    fontSize: "12px",
                    fontWeight: 700,
                    textDecoration: "none",
                  }}
                >
                  Đăng ký
                </Link>
              </div>
            )}
          </div>
        </header>
        <main className="tutor-main student-main">{children}</main>
      </div>
    </div>
  );
}

function TutorsRoute() {
  const { user } = useAuth();
  const activeToken = localStorage.getItem("token");
  const role = user?.role || localStorage.getItem("role");
  if (activeToken && role === "student") {
    return <Navigate replace to="/?tab=tutors" />;
  }
  return (
    <PublicTutorLayout>
      <TutorList />
    </PublicTutorLayout>
  );
}

function TutorProfileRoute() {
  const { user } = useAuth();
  const activeToken = localStorage.getItem("token");
  const role = user?.role || localStorage.getItem("role");
  if (activeToken && role === "student") {
    return <StudentDashboard />;
  }
  return (
    <PublicTutorLayout>
      <TutorProfile />
    </PublicTutorLayout>
  );
}

export default function App() {
  return (
    <AuthProvider>
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/payment/:enrollmentId" element={<TuitionPayment />} />
        <Route path="/payment/test/:enrollmentId" element={<TuitionPayment />} />
        <Route path="/tutors" element={<TutorsRoute />} />
        <Route path="/tutors/:id" element={<TutorProfileRoute />} />
        <Route
          path="/tutor/account"
          element={
            <ProtectedRoute roles={["tutor"]}>
              <Navigate replace to="/?tab=profile" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tutor/schedule"
          element={
            <ProtectedRoute roles={["tutor"]}>
              <PublicTutorLayout>
                <TutorSchedule />
              </PublicTutorLayout>
            </ProtectedRoute>
          }
        />
      </Routes>
    </Router>
    </AuthProvider>
  );
}
