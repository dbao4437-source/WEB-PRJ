import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowUpRight,
  Bell,
  BookOpen,
  Check,
<<<<<<< HEAD
  ChevronDown,
=======
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
  ClipboardList,
  GraduationCap,
  History,
  LayoutDashboard,
  LogOut,
  Search,
  ShieldAlert,
  Users,
  UserRoundCheck,
  UserRoundX,
  Wallet,
} from "lucide-react";
import {
  ActivityPanel,
  AlertPanel,
  SessionPanel,
  TutorPanel,
} from "./AdminManagementPanels";
import AdminPaymentStats from "./features/enrollments/components/AdminPaymentStats";
import AdminTuitionPanel from "./features/enrollments/components/AdminTuitionPanel";
import "./AdminDashboard.css";

type AdminUser = {
  _id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: "student" | "tutor" | "admin";
  status: "active" | "blocked";
  createdAt: string;
};

type DashboardData = {
  stats: {
    totalUsers: number;
    students: number;
    tutors: number;
    blockedUsers: number;
    pendingEnrollments: number;
    totalEnrollments: number;
    paidCount: number;
    unpaidCount: number;
    awaitingPaymentConfirmationCount: number;
    totalRevenue: number;
    totalTutorPayout: number;
    tuitionAfterPayouts: number;
    monthlyRevenue: Array<{ month: number; revenue: number }>;
    statusBreakdown: Array<{ status: string; count: number }>;
  };
  users: AdminUser[];
  enrollments: AdminEnrollment[];
  studentDirectory: AdminStudent[];
  tutors: AdminTutor[];
  alerts: AdminAlert[];
  auditLogs: AdminAuditEntry[];
};

type AdminStudent = {
  _id: string;
  fullName: string;
  grade: string;
  classCount: number;
};
export type AdminTutor = {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  status: "active" | "blocked";
  title: string;
  subjects: string[];
  institution: string;
  major: string;
  rating: number;
  reviewCount: number;
  classCount: number;
  pendingCount: number;
  pricePerSession: number;
<<<<<<< HEAD
=======
  sessionsPerCourse: number;
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
};
export type AdminAlert = {
  id: string;
  enrollmentId: string;
  studentId: string;
  type: "pending" | "missing-link" | "missing-schedule";
  title: string;
  detail: string;
};
export type AdminAuditEntry = {
  _id: string;
  actorName: string;
  action: string;
  targetType: string;
  targetLabel: string;
  details: string;
  createdAt: string;
};

export type AdminEnrollment = {
  _id: string;
  studentId: string;
  studentName: string;
  grade: string;
  className: string;
  subject: string;
  tutorName: string;
  dayOfWeek?: number;
  daysOfWeek?: number[];
  startTime: string;
  startDate: string;
  endDate: string;
  durationMinutes: number;
  feePerSession?: number;
  totalSessions?: number;
  tuitionFee?: number;
  paymentStatus?: 'unpaid' | 'pending_confirmation' | 'paid';
  paymentMode?: 'test' | 'manual' | 'gateway';
  paymentRecipient?: 'center' | null;
  tutorPayout?: { amount: number; reference: string; paidAt: string } | null;
  paymentSubmittedAt?: string | null;
  paidAt?: string | null;
  status: string;
  meetingLink: string;
  sessions: Array<{
    lessonDate: string;
    completedAt?: string | null;
    rating?: number;
    feedback?: string;
  }>;
<<<<<<< HEAD
  cancellationRequests?: Array<{
    _id?: string;
    lessonDate: string;
    reason: string;
    proposedSchedules: Array<{ date: string; time: string }>;
    status: 'pending' | 'approved' | 'rejected';
    submittedAt?: string;
  }>;
};

const getEnrollmentPaymentLabel = (item: AdminEnrollment) =>
  item.paymentStatus === "paid"
    ? item.paymentMode === "test"
      ? "Không tính doanh thu"
      : "Đã thanh toán"
    : item.paymentStatus === "pending_confirmation"
      ? "Chờ xác nhận"
      : "Chưa thanh toán";

=======
};

>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
const roleNames: Record<AdminUser["role"], string> = {
  student: "Học viên",
  tutor: "Gia sư",
  admin: "Quản trị viên",
};
const normalizeSearchText = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLocaleLowerCase("vi-VN");
const toDateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const buildUpcomingSessions = (enrollments: AdminEnrollment[]) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Array.from({ length: 14 }, (_, offset) => {
    const date = new Date(today);
    date.setDate(today.getDate() + offset);
    return { date, dateKey: toDateKey(date) };
  })
    .flatMap(({ date, dateKey }) =>
      enrollments
        .filter(
          (enrollment) =>
            enrollment.status === "active" &&
            (enrollment.daysOfWeek?.length ? enrollment.daysOfWeek : [enrollment.dayOfWeek]).includes(date.getDay()) &&
            Boolean(enrollment.startTime) &&
            (!enrollment.startDate || dateKey >= enrollment.startDate) &&
            (!enrollment.endDate || dateKey <= enrollment.endDate),
        )
        .map((enrollment) => ({ enrollment, lessonDate: dateKey })),
    )
    .sort((a, b) =>
      `${a.lessonDate} ${a.enrollment.startTime}`.localeCompare(
        `${b.lessonDate} ${b.enrollment.startTime}`,
      ),
    );
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [section, setSection] = useState<
    | "overview"
    | "accounts"
    | "classes"
    | "sessions"
    | "tutors"
    | "alerts"
    | "activity"
    | "finance"
  >("overview");
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [savingId, setSavingId] = useState("");
  const [savingLinkId, setSavingLinkId] = useState("");
  const [linkDrafts, setLinkDrafts] = useState<Record<string, string>>({});
  const [classQuery, setClassQuery] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState("");
<<<<<<< HEAD
  const [classCardQuery, setClassCardQuery] = useState("");
  const [classFilter, setClassFilter] = useState<
    "all" | "pending" | "unpaid" | "missing-link" | "rejected"
  >("all");
  const [savingEnrollmentId, setSavingEnrollmentId] = useState("");
  const [activitySearch, setActivitySearch] = useState("");
  const [searchedActivityEntries, setSearchedActivityEntries] = useState<AdminAuditEntry[] | null>(null);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityError, setActivityError] = useState("");
=======
  const [savingEnrollmentId, setSavingEnrollmentId] = useState("");
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10

  const loadDashboard = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const response = await fetch(
        "http://localhost:5000/api/auth/admin/dashboard",
        { headers: { Authorization: `Bearer ${token}` } },
      );
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.message || "Không thể tải dữ liệu quản trị");
      setData(result.data);
      setLinkDrafts(
        Object.fromEntries(
          (result.data.enrollments || []).map((item: AdminEnrollment) => [
            item._id,
            item.meetingLink || "",
          ]),
        ),
      );
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Không thể kết nối máy chủ",
      );
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

<<<<<<< HEAD
  useEffect(() => {
    const searchTerm = activitySearch.trim();
    if (section !== "activity" || !searchTerm) {
      setSearchedActivityEntries(null);
      setActivityLoading(false);
      setActivityError("");
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setActivityLoading(true);
      setActivityError("");
      try {
        const response = await fetch(
          `http://localhost:5000/api/auth/admin/audit-logs?search=${encodeURIComponent(searchTerm)}`,
          {
            headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
            signal: controller.signal,
          },
        );
        if (!response.headers.get("content-type")?.includes("application/json")) {
          throw new Error(
            response.status === 404
              ? "API tìm kiếm lịch sử chưa được cập nhật. Hãy khởi động lại backend."
              : "Máy chủ trả về dữ liệu không hợp lệ khi tìm lịch sử.",
          );
        }
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.message || "Không thể tìm lịch sử thao tác.");
        }
        setSearchedActivityEntries(result.data.entries || []);
      } catch (searchError) {
        if (!controller.signal.aborted) {
          setSearchedActivityEntries([]);
          setActivityError(
            searchError instanceof Error
              ? searchError.message
              : "Không thể tìm lịch sử thao tác.",
          );
        }
      } finally {
        if (!controller.signal.aborted) setActivityLoading(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [activitySearch, section]);

=======
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
  const filteredUsers = useMemo(
    () =>
      (data?.users || []).filter((user) => {
        const matchesRole = roleFilter === "all" || user.role === roleFilter;
        const text =
          `${user.fullName} ${user.email} ${user.phone || ""}`.toLocaleLowerCase();
        return matchesRole && text.includes(query.trim().toLocaleLowerCase());
      }),
    [data, query, roleFilter],
  );

  const matchingStudents = useMemo(
    () =>
      (data?.studentDirectory || [])
        .filter((student) =>
          normalizeSearchText(student.fullName).includes(
            normalizeSearchText(classQuery.trim()),
          ),
        )
        .slice(0, 30),
    [classQuery, data],
  );
  const selectedStudent = data?.studentDirectory.find(
    (student) => student._id === selectedStudentId,
  );
  const studentEnrollments = useMemo(
    () =>
      (data?.enrollments || []).filter(
        (item) => item.studentId === selectedStudentId,
      ),
    [data, selectedStudentId],
  );
<<<<<<< HEAD
  const studentClassCounts = useMemo(
    () => ({
      all: studentEnrollments.length,
      pending: studentEnrollments.filter((item) => item.status === "pending").length,
      unpaid: studentEnrollments.filter((item) => item.paymentStatus !== "paid").length,
      missingLink: studentEnrollments.filter((item) => !item.meetingLink?.trim()).length,
      rejected: studentEnrollments.filter((item) => item.status === "rejected").length,
    }),
    [studentEnrollments],
  );
  const filteredStudentEnrollments = useMemo(() => {
    const searchTerm = normalizeSearchText(classCardQuery.trim());
    return studentEnrollments.filter((item) => {
      const matchesSearch =
        !searchTerm ||
        normalizeSearchText(
          `${item.subject} ${item.className} ${item.tutorName}`,
        ).includes(searchTerm);
      const matchesFilter =
        classFilter === "all" ||
        (classFilter === "pending" && item.status === "pending") ||
        (classFilter === "unpaid" && item.paymentStatus !== "paid") ||
        (classFilter === "missing-link" && !item.meetingLink?.trim()) ||
        (classFilter === "rejected" && item.status === "rejected");
      return matchesSearch && matchesFilter;
    });
  }, [classCardQuery, classFilter, studentEnrollments]);
=======
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
  const upcomingSessions = useMemo(
    () => buildUpcomingSessions(data?.enrollments || []),
    [data],
  );
  const completedSessions = useMemo(
    () =>
      (data?.enrollments || [])
        .flatMap((enrollment) =>
          (enrollment.sessions || [])
            .filter((session) => session.completedAt)
            .map((session) => ({ enrollment, session })),
        )
        .sort((a, b) =>
          b.session.lessonDate.localeCompare(a.session.lessonDate),
        ),
    [data],
  );

  const toggleStatus = async (user: AdminUser) => {
    setSavingId(user._id);
    setError("");
    try {
      const response = await fetch(
        `http://localhost:5000/api/auth/admin/status/${user._id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify({
            status: user.status === "active" ? "blocked" : "active",
          }),
        },
      );
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.message || "Không thể cập nhật tài khoản");
      await loadDashboard();
    } catch (actionError) {
      setError(
        actionError instanceof Error
          ? actionError.message
          : "Không thể cập nhật tài khoản",
      );
    } finally {
      setSavingId("");
    }
  };

  const saveMeetingLink = async (enrollment: AdminEnrollment) => {
    setSavingLinkId(enrollment._id);
    setError("");
    try {
      const response = await fetch(
        `http://localhost:5000/api/auth/admin/students/${enrollment.studentId}/enrollments/${enrollment._id}/meeting-link`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify({
            meetingLink: linkDrafts[enrollment._id] || "",
          }),
        },
      );
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.message || "Không thể cập nhật link phòng học");
      setData((current) =>
        current
          ? {
              ...current,
              enrollments: current.enrollments.map((item) =>
                item._id === enrollment._id
                  ? { ...item, meetingLink: result.data.meetingLink }
                  : item,
              ),
            }
          : current,
      );
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Không thể cập nhật link phòng học",
      );
    } finally {
      setSavingLinkId("");
    }
  };

  const decideEnrollment = async (
    enrollment: AdminEnrollment,
    status: "active" | "rejected",
  ) => {
    setSavingEnrollmentId(enrollment._id);
    setError("");
    try {
      const response = await fetch(
        `http://localhost:5000/api/auth/admin/students/${enrollment.studentId}/enrollments/${enrollment._id}/status`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify({ status }),
        },
      );
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.message || "Không thể cập nhật yêu cầu lớp học");
      await loadDashboard();
    } catch (decisionError) {
      setError(
        decisionError instanceof Error
          ? decisionError.message
          : "Không thể cập nhật yêu cầu lớp học",
      );
    } finally {
      setSavingEnrollmentId("");
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("userId");
    navigate("/login");
  };

  const stats = data?.stats;
<<<<<<< HEAD
  const saveTutorCourseSettings = async (id: string, settings: Pick<AdminTutor, "pricePerSession">) => {
=======
  const saveTutorCourseSettings = async (id: string, settings: Pick<AdminTutor, "pricePerSession" | "sessionsPerCourse">) => {
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
    const response = await fetch(`http://localhost:5000/api/auth/admin/tutors/${id}/course-settings`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(settings),
    });
    const result = await response.json();
<<<<<<< HEAD
    if (!response.ok) throw new Error(result.message || "Không thể lưu học phí.");
=======
    if (!response.ok) throw new Error(result.message || "Không thể lưu học phí và số buổi.");
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
    setData((current) => current && ({
      ...current,
      tutors: current.tutors.map((tutor) => tutor._id === id ? { ...tutor, ...settings } : tutor),
    }));
  };

  const sectionTitles = {
    overview: "Bảng điều khiển",
    accounts: "Quản lý tài khoản",
    classes: "Lớp học & phòng học",
    sessions: "Theo dõi buổi học",
    tutors: "Quản lý gia sư",
    alerts: "Cảnh báo cần xử lý",
    activity: "Lịch sử hoạt động",
    finance: "Tài chính",
  };

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <span className="admin-brand-mark">T</span>
          <span>
            Tutor<span>Center</span>
            <small>QUẢN TRỊ</small>
          </span>
        </div>
        <nav className="admin-sidebar-nav">
          <button
            className={`admin-nav-item ${section === "overview" ? "active" : ""}`}
            onClick={() => setSection("overview")}
          >
            <LayoutDashboard size={18} />
            Tổng quan
          </button>
          <button
            className={`admin-nav-item ${section === "accounts" ? "active" : ""}`}
            onClick={() => setSection("accounts")}
          >
            <Users size={18} />
            Tài khoản
          </button>
          <button
            className={`admin-nav-item ${section === "classes" ? "active" : ""}`}
            onClick={() => setSection("classes")}
          >
            <BookOpen size={18} />
            Lớp học &amp; phòng học
          </button>
          <button
            className={`admin-nav-item ${section === "sessions" ? "active" : ""}`}
            onClick={() => setSection("sessions")}
          >
            <ClipboardList size={18} />
            Buổi học
          </button>
          <button
            className={`admin-nav-item ${section === "tutors" ? "active" : ""}`}
            onClick={() => setSection("tutors")}
          >
            <GraduationCap size={18} />
            Gia sư
          </button>
          <button
            className={`admin-nav-item ${section === "finance" ? "active" : ""}`}
            onClick={() => setSection("finance")}
          >
            <Wallet size={18} />
            Tài chính{stats?.awaitingPaymentConfirmationCount ? ` · ${stats.awaitingPaymentConfirmationCount}` : ""}
          </button>
          <button
            className={`admin-nav-item ${section === "alerts" ? "active" : ""}`}
            onClick={() => setSection("alerts")}
          >
            <ShieldAlert size={18} />
            Cảnh báo{data?.alerts?.length ? ` · ${data.alerts.length}` : ""}
          </button>
          <button
            className={`admin-nav-item ${section === "activity" ? "active" : ""}`}
            onClick={() => setSection("activity")}
          >
            <History size={18} />
            Lịch sử
          </button>
        </nav>
<<<<<<< HEAD
=======
        <div className="admin-sidebar-bottom">
          <button className="admin-logout" onClick={logout}>
            <LogOut size={17} />
            Đăng xuất
          </button>
        </div>
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <span className="admin-breadcrumb">
              TutorCenter <span>/</span> {sectionTitles[section]}
            </span>
            <h1>{sectionTitles[section]}</h1>
          </div>
          <div className="admin-topbar-right">
            <button className="admin-notification" aria-label="Thông báo">
              <Bell size={18} />
            </button>
            <div className="admin-user-chip">
              <span>AD</span>
              <div>
                <strong>Quản trị viên</strong>
              </div>
            </div>
<<<<<<< HEAD
            <button className="admin-logout admin-topbar-logout" onClick={logout}>
              <LogOut size={17} />
              Đăng xuất
            </button>
=======
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
          </div>
        </header>

        {error && (
          <div className="admin-alert" role="alert">
            {error}
            <button onClick={() => void loadDashboard()}>Thử lại</button>
          </div>
        )}
        {loading && !data ? (
          <div className="admin-loading">
            <span />
            Đang tải dữ liệu…
          </div>
        ) : section === "overview" ? (
          <div className="admin-content">
            <section className="admin-welcome">
              <div>
                <h2>Xin chào, quản trị viên</h2>
              </div>
              <div className="admin-welcome-art">
                <Activity size={30} aria-hidden="true" />
              </div>
            </section>
            <section className="admin-stat-grid">
              <article className="admin-stat-card">
                <div className="admin-stat-top">
                  <span>Tổng tài khoản</span>
                  <span className="admin-stat-icon violet">
                    <Users size={18} />
                  </span>
                </div>
                <strong>{stats?.totalUsers ?? "—"}</strong>
              </article>
              <article className="admin-stat-card">
                <div className="admin-stat-top">
                  <span>Học viên</span>
                  <span className="admin-stat-icon blue">
                    <GraduationCap size={18} />
                  </span>
                </div>
                <strong>{stats?.students ?? "—"}</strong>
              </article>
              <article className="admin-stat-card">
                <div className="admin-stat-top">
                  <span>Gia sư</span>
                  <span className="admin-stat-icon amber">
                    <BookOpen size={18} />
                  </span>
                </div>
                <strong>{stats?.tutors ?? "—"}</strong>
              </article>
              <article className="admin-stat-card">
                <div className="admin-stat-top">
                  <span>Yêu cầu chờ xử lý</span>
                  <span className="admin-stat-icon rose">
                    <Activity size={18} />
                  </span>
                </div>
                <strong>{stats?.pendingEnrollments ?? "—"}</strong>
              </article>
            </section>
            <AdminPaymentStats stats={stats} />
            <section className="admin-panel admin-overview-alerts">
              <div className="admin-panel-heading">
                <div>
                  <span className="admin-eyebrow">THEO DÕI HỆ THỐNG</span>
                  <h3>
                    {data?.alerts?.length
                      ? `${data.alerts.length} mục cần chú ý`
                      : "Không có cảnh báo mới"}
                  </h3>
                </div>
                <button
                  className="admin-text-button"
                  onClick={() => setSection("alerts")}
                >
                  Mở cảnh báo <ArrowUpRight size={15} />
                </button>
              </div>
              {data?.alerts?.length ? (
                data.alerts.slice(0, 3).map((alert) => (
                  <button
                    className="admin-overview-alert-row"
                    key={alert.id}
                    onClick={() => {
                      if (alert.type === "pending") setSection("alerts");
                      else {
                        setSelectedStudentId(alert.studentId);
                        setClassQuery("");
                        setSection("classes");
                      }
                    }}
                  >
                    <span>{alert.title}</span>
                    <small>{alert.detail}</small>
                    <ArrowUpRight size={14} />
                  </button>
                ))
              ) : (
                <div className="admin-health-row">
                  <span className="admin-health-indicator">
                    <Check size={14} />
                  </span>
                  <div>
                    <strong>Chưa có lớp cần xử lý.</strong>
                  </div>
                </div>
              )}
            </section>
            <section className="admin-lower-grid">
              <article className="admin-panel admin-quick-panel">
                <div className="admin-panel-heading">
                  <div>
                    <span className="admin-eyebrow">QUẢN LÝ</span>
                    <h3>Truy cập nhanh</h3>
                  </div>
                </div>
                <button
                  className="admin-quick-link"
                  onClick={() => setSection("accounts")}
                >
                  <span className="admin-quick-icon">
                    <Users size={18} />
                  </span>
                  <span>
                    <strong>Danh sách tài khoản</strong>
                    <small>Tìm, lọc và cập nhật trạng thái</small>
                  </span>
                  <ArrowUpRight size={17} />
                </button>
              </article>
              <article className="admin-panel admin-summary-panel">
                <div className="admin-panel-heading">
                  <div>
                    <span className="admin-eyebrow">TÀI KHOẢN</span>
                    <h3>Trạng thái tài khoản</h3>
                  </div>
                </div>
                <div className="admin-summary-row">
                  <span>
                    <UserRoundCheck size={16} /> Đang hoạt động
                  </span>
                  <strong>
                    {Math.max(
                      (stats?.totalUsers || 0) - (stats?.blockedUsers || 0),
                      0,
                    )}
                  </strong>
                </div>
                <div className="admin-summary-row">
                  <span>
                    <UserRoundX size={16} /> Đã tạm khóa
                  </span>
                  <strong>{stats?.blockedUsers ?? "—"}</strong>
                </div>
                <div className="admin-summary-footer">
                  <span>Tổng số học viên và gia sư</span>
                  <strong>
                    {(stats?.students || 0) + (stats?.tutors || 0)}
                  </strong>
                </div>
              </article>
            </section>
            <section className="admin-panel admin-recent-panel">
              <div className="admin-panel-heading">
                <div>
                  <span className="admin-eyebrow">MỚI THAM GIA</span>
                  <h3>Tài khoản gần đây</h3>
                </div>
                <button
                  className="admin-text-button"
                  onClick={() => setSection("accounts")}
                >
                  Xem tất cả <ArrowUpRight size={15} />
                </button>
              </div>
              <UserTable
                users={(data?.users || []).slice(0, 5)}
                savingId={savingId}
                onToggle={toggleStatus}
              />
            </section>
          </div>
        ) : section === "finance" ? (
          <div className="admin-content">
            <AdminPaymentStats stats={stats} />
            <AdminTuitionPanel enrollments={data?.enrollments || []} onRefresh={loadDashboard} />
          </div>
        ) : section === "classes" ? (
          <div className="admin-content">
            <section className="admin-panel admin-classes-panel">
              <div className="admin-panel-heading">
                <div>
                  <span className="admin-eyebrow">LỚP HỌC &amp; LỊCH DẠY</span>
                  <h3>
                    {selectedStudent
                      ? `Lớp học của ${selectedStudent.fullName}`
                      : "Tìm học viên để quản lý lớp"}
                  </h3>
                  <p>
                    Nhập tên học viên, chọn đúng người trong kết quả rồi cập
                    nhật link cho các lớp của bạn ấy.
                  </p>
                </div>
                <button
                  className="admin-refresh-button"
                  onClick={() => void loadDashboard()}
                >
                  <Activity size={15} /> Làm mới
                </button>
              </div>
              <label className="admin-search admin-class-search">
                <Search size={17} />
                <input
                  value={classQuery}
                  onChange={(event) => {
                    setClassQuery(event.target.value);
                    setSelectedStudentId("");
                  }}
                  placeholder="Nhập tên học viên…"
                />
              </label>
              {selectedStudent ? (
                <>
                  <div className="admin-selected-student">
                    <div>
                      <span>
                        {selectedStudent.fullName
                          .trim()
                          .charAt(0)
                          .toLocaleUpperCase("vi-VN") || "H"}
                      </span>
                      <div>
                        <strong>{selectedStudent.fullName}</strong>
                        <small>
                          {selectedStudent.grade
                            ? `Lớp ${selectedStudent.grade}`
                            : "Chưa cập nhật khối lớp"}{" "}
                          · {studentEnrollments.length} lớp
                        </small>
                      </div>
                    </div>
<<<<<<< HEAD
                    <button
                      onClick={() => {
                        setSelectedStudentId("");
                        setClassCardQuery("");
                        setClassFilter("all");
                      }}
                    >
=======
                    <button onClick={() => setSelectedStudentId("")}>
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
                      Đổi học viên
                    </button>
                  </div>
                  {studentEnrollments.length ? (
<<<<<<< HEAD
                    <>
                      <div className="admin-class-tools">
                        <label className="admin-search admin-class-detail-search">
                          <Search size={16} />
                          <input
                            value={classCardQuery}
                            onChange={(event) => setClassCardQuery(event.target.value)}
                            placeholder="Tìm theo môn học, lớp hoặc gia sư…"
                          />
                        </label>
                        <div className="admin-class-filters" aria-label="Lọc lớp học">
                          <button
                            type="button"
                            className={classFilter === "all" ? "active" : ""}
                            aria-pressed={classFilter === "all"}
                            onClick={() => setClassFilter("all")}
                          >
                            Tất cả <span>{studentClassCounts.all}</span>
                          </button>
                          <button
                            type="button"
                            className={classFilter === "pending" ? "active" : ""}
                            aria-pressed={classFilter === "pending"}
                            onClick={() => setClassFilter("pending")}
                          >
                            Chờ duyệt <span>{studentClassCounts.pending}</span>
                          </button>
                          <button
                            type="button"
                            className={classFilter === "unpaid" ? "active" : ""}
                            aria-pressed={classFilter === "unpaid"}
                            onClick={() => setClassFilter("unpaid")}
                          >
                            Chưa thanh toán <span>{studentClassCounts.unpaid}</span>
                          </button>
                          <button
                            type="button"
                            className={classFilter === "missing-link" ? "active" : ""}
                            aria-pressed={classFilter === "missing-link"}
                            onClick={() => setClassFilter("missing-link")}
                          >
                            Thiếu link <span>{studentClassCounts.missingLink}</span>
                          </button>
                          <button
                            type="button"
                            className={classFilter === "rejected" ? "active" : ""}
                            aria-pressed={classFilter === "rejected"}
                            onClick={() => setClassFilter("rejected")}
                          >
                            Đã từ chối <span>{studentClassCounts.rejected}</span>
                          </button>
                        </div>
                        <span className="admin-class-result-count">
                          Hiển thị {filteredStudentEnrollments.length}/{studentEnrollments.length} lớp
                        </span>
                      </div>
                      {filteredStudentEnrollments.length ? (
                        <div className="admin-class-list">
                          {filteredStudentEnrollments.map((item) => (
                            <details className="admin-class-card" key={item._id}>
                              <summary className="admin-class-summary">
                                <span className="admin-class-summary-main">
                                  <span className={`admin-role-badge student admin-class-status ${item.status}`}>
                                    {item.status === "pending"
                                      ? "Chờ gia sư xác nhận"
                                      : item.status === "rejected"
                                        ? "Đã từ chối"
                                        : "Đang học"}
                                  </span>
                                  <span className="admin-class-summary-name">
                                    <strong>
                                      {item.subject} · {item.className || `Lớp ${item.grade || "chưa rõ"}`}
                                    </strong>
                                    <small>Gia sư: {item.tutorName}</small>
                                  </span>
                                </span>
                                <span className="admin-class-summary-meta">
                                  <span className={`admin-class-mini-payment ${item.paymentStatus || "unpaid"} ${item.paymentMode === "test" ? "test" : ""}`}>
                                    {getEnrollmentPaymentLabel(item)}
                                  </span>
                                  <span className={`admin-class-link-state ${item.meetingLink?.trim() ? "has-link" : "missing-link"}`}>
                                    {item.meetingLink?.trim() ? "Đã có link" : "Thiếu link"}
                                  </span>
                                  <span className="admin-class-sessions">
                                    {item.sessions?.length || 0} buổi
                                  </span>
                                </span>
                                <span className="admin-class-expand">
                                  Chi tiết <ChevronDown size={15} />
                                </span>
                              </summary>
                              <div className="admin-class-details">
=======
                    <div className="admin-class-list">
                      {studentEnrollments.map((item) => (
                        <article className="admin-class-card" key={item._id}>
                          <div className="admin-class-heading">
                            <div>
                              <span className="admin-role-badge student">
                                {item.status === "pending"
                                  ? "Chờ gia sư xác nhận"
                                  : item.status === "rejected"
                                    ? "Đã từ chối"
                                    : "Đang học"}
                              </span>
                              <h4>
                                {item.subject}{" "}
                                <small>
                                  ·{" "}
                                  {item.className ||
                                    `Lớp ${item.grade || "chưa rõ"}`}
                                </small>
                              </h4>
                            </div>
                            <span className="admin-class-sessions">
                              {item.sessions?.length || 0} buổi đã ghi nhận
                            </span>
                          </div>
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
                          <div className="admin-class-people">
                            <div>
                              <small>HỌC VIÊN</small>
                              <strong>{item.studentName}</strong>
                            </div>
                            <div>
                              <small>GIA SƯ</small>
                              <strong>{item.tutorName}</strong>
                            </div>
                          </div>
                          <div className="admin-class-schedule">
                            <span>
                              <strong>Lịch:</strong>{" "}
                              {!(item.daysOfWeek?.length ? item.daysOfWeek : [item.dayOfWeek]).some((day) => Number.isInteger(day))
                                ? "Chưa xếp ngày"
                                : (item.daysOfWeek?.length ? item.daysOfWeek : [item.dayOfWeek]).map((day) => [
                                    "Chủ Nhật",
                                    "Thứ 2",
                                    "Thứ 3",
                                    "Thứ 4",
                                    "Thứ 5",
                                    "Thứ 6",
                                    "Thứ 7",
                                  ][day!]).join(" & ")}{" "}
                              · {item.startTime || "Chưa xếp giờ"} ·{" "}
                              {item.durationMinutes || 90} phút
                            </span>
                            <span>
                              <strong>Thời hạn:</strong>{" "}
                              {item.startDate || "Chưa đặt"} –{" "}
                              {item.endDate || "Chưa đặt"}
                            </span>
                          </div>
                          {(item.feePerSession || item.tuitionFee) ? (
<<<<<<< HEAD
                            <p className="admin-class-tuition">
                              <span>Học phí khóa</span>
                              <strong>
                                {item.totalSessions || 0} buổi ×{" "}
                                {Number(item.feePerSession || 0).toLocaleString("vi-VN")} ₫
                                <span aria-hidden="true"> = </span>
                                {Number(item.tuitionFee || 0).toLocaleString("vi-VN")} ₫
                              </strong>
                            </p>
                          ) : null}
                          <div className={`admin-class-payment ${item.paymentStatus || "unpaid"} ${item.paymentMode === "test" ? "test" : ""}`}>
                            <span>Thanh toán</span>
                            <strong>{getEnrollmentPaymentLabel(item)}</strong>
                            {item.paidAt ? (
                              <small>{new Date(item.paidAt).toLocaleDateString("vi-VN")}</small>
                            ) : item.paymentSubmittedAt ? (
                              <small>
                                Gửi lúc {new Date(item.paymentSubmittedAt).toLocaleDateString("vi-VN")}
                              </small>
                            ) : null}
                          </div>
=======
                            <p style={{ margin: '8px 0', fontWeight: 700 }}>
                              Học phí khóa: {item.totalSessions || 0} buổi × {Number(item.feePerSession || 0).toLocaleString('vi-VN')} ₫ = {Number(item.tuitionFee || 0).toLocaleString('vi-VN')} ₫
                            </p>
                          ) : null}
                          <p style={{ margin: '6px 0', color: item.paymentStatus === 'paid' && item.paymentMode !== 'test' ? '#15803d' : '#b45309' }}>
                            Học phí: {item.paymentStatus === 'paid' ? (item.paymentMode === 'test' ? 'Không tính doanh thu' : 'Đã thanh toán') : item.paymentStatus === 'pending_confirmation' ? 'Chờ xác nhận' : 'Chưa thanh toán'}{item.paidAt ? ` · ${new Date(item.paidAt).toLocaleDateString('vi-VN')}` : item.paymentSubmittedAt ? ` · Gửi lúc ${new Date(item.paymentSubmittedAt).toLocaleDateString('vi-VN')}` : ''}
                          </p>
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
                          {item.sessions?.length > 0 && (
                            <div className="admin-class-session-list">
                              <strong>Buổi đã ghi nhận:</strong>
                              {item.sessions
                                .slice()
                                .sort((a, b) =>
                                  b.lessonDate.localeCompare(a.lessonDate),
                                )
                                .map((session) => (
<<<<<<< HEAD
                                  <span
                                    className={session.completedAt ? "completed" : "pending"}
                                    key={session.lessonDate}
                                  >
=======
                                  <span key={session.lessonDate}>
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
                                    {session.lessonDate}
                                    {session.completedAt
                                      ? " · Hoàn thành"
                                      : " · Chưa hoàn thành"}
                                  </span>
                                ))}
                            </div>
                          )}
<<<<<<< HEAD
                          {item.cancellationRequests?.length ? (
                            <div className="admin-cancellation-request-list">
                                <strong>Yêu cầu hủy ca</strong>
                                {item.cancellationRequests.slice().reverse().map((request) => (
                                  <article key={request._id || `${item._id}-${request.lessonDate}`}>
                                    <span>{request.lessonDate} · {request.status === 'pending' ? 'Chờ giáo vụ xử lý' : request.status === 'approved' ? 'Đã duyệt' : 'Đã từ chối'}</span>
                                    <p>{request.reason}</p>
                                    <small>Lịch đề xuất: {request.proposedSchedules.map(({ date, time }) => `${date} ${time}`).join(' · ')}</small>
                                  </article>
                                ))}
                            </div>
                          ) : null}
=======
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
                          {item.status === "pending" && (
                            <div className="admin-enrollment-actions">
                              <span>Yêu cầu này đang chờ duyệt</span>
                              <div>
                                <button
                                  type="button"
                                  className="admin-approve-button"
                                  disabled={savingEnrollmentId === item._id}
                                  onClick={() =>
                                    void decideEnrollment(item, "active")
                                  }
                                >
                                  {savingEnrollmentId === item._id
                                    ? "Đang lưu…"
                                    : "Duyệt lớp"}
                                </button>
                                <button
                                  type="button"
                                  className="admin-reject-button"
                                  disabled={savingEnrollmentId === item._id}
                                  onClick={() =>
                                    void decideEnrollment(item, "rejected")
                                  }
                                >
                                  Từ chối
                                </button>
                              </div>
                            </div>
                          )}
                          <form
                            className="admin-meeting-link-form"
                            onSubmit={(event) => {
                              event.preventDefault();
                              void saveMeetingLink(item);
                            }}
                          >
                            <label htmlFor={`meeting-link-${item._id}`}>
                              LINK PHÒNG HỌC
                            </label>
                            <div>
                              <input
                                id={`meeting-link-${item._id}`}
                                type="url"
                                value={linkDrafts[item._id] || ""}
                                onChange={(event) =>
                                  setLinkDrafts((current) => ({
                                    ...current,
                                    [item._id]: event.target.value,
                                  }))
                                }
                                placeholder="https://meet.google.com/..."
                              />
                              <button
                                type="submit"
                                disabled={savingLinkId === item._id}
                              >
                                {savingLinkId === item._id
                                  ? "Đang lưu…"
                                  : "Lưu link phòng"}
                              </button>
                            </div>
                            {item.meetingLink && (
                              <a
                                className="admin-current-link"
                                href={item.meetingLink}
                                target="_blank"
                                rel="noreferrer"
                              >
                                Mở link hiện tại ↗
                              </a>
                            )}
                          </form>
<<<<<<< HEAD
                              </div>
                            </details>
                          ))}
                        </div>
                      ) : (
                        <div className="admin-class-filter-empty">
                          <strong>Không tìm thấy lớp phù hợp</strong>
                          <span>Thử đổi từ khóa hoặc chọn bộ lọc khác.</span>
                          <button
                            type="button"
                            onClick={() => {
                              setClassCardQuery("");
                              setClassFilter("all");
                            }}
                          >
                            Xóa bộ lọc
                          </button>
                        </div>
                      )}
                    </>
=======
                        </article>
                      ))}
                    </div>
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
                  ) : (
                    <div className="admin-class-empty">
                      <BookOpen size={25} />
                      <strong>Học viên này chưa có lớp học</strong>
                      <span>
                        Các lớp sẽ xuất hiện sau khi học viên gửi yêu cầu đăng
                        ký.
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <div className="admin-student-results">
                  {matchingStudents.length ? (
                    matchingStudents.map((student) => (
                      <button
                        className="admin-student-result"
                        key={student._id}
<<<<<<< HEAD
                        onClick={() => {
                          setSelectedStudentId(student._id);
                          setClassCardQuery("");
                          setClassFilter("all");
                        }}
=======
                        onClick={() => setSelectedStudentId(student._id)}
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
                      >
                        <span className="admin-avatar">
                          {student.fullName
                            .trim()
                            .charAt(0)
                            .toLocaleUpperCase("vi-VN") || "H"}
                        </span>
                        <span>
                          <strong>{student.fullName}</strong>
                          <small>
                            {student.grade
                              ? `Lớp ${student.grade}`
                              : "Chưa cập nhật khối lớp"}
                          </small>
                        </span>
                        <em>{student.classCount} lớp</em>
                        <ArrowUpRight size={16} />
                      </button>
                    ))
                  ) : (
                    <div className="admin-class-empty">
                      <Users size={24} />
                      <strong>Không tìm thấy học viên</strong>
                      <span>Thử nhập họ tên đầy đủ hoặc một phần tên.</span>
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>
        ) : section === "sessions" ? (
          <div className="admin-content">
            <SessionPanel
              upcoming={upcomingSessions}
              completed={completedSessions}
            />
          </div>
        ) : section === "tutors" ? (
          <div className="admin-content">
            <TutorPanel
              tutors={data?.tutors || []}
              savingId={savingId}
              onToggle={toggleStatus}
              onSaveCourse={saveTutorCourseSettings}
            />
          </div>
        ) : section === "alerts" ? (
          <div className="admin-content">
            <AlertPanel
              alerts={data?.alerts || []}
              enrollments={data?.enrollments || []}
              savingId={savingEnrollmentId}
              onDecide={decideEnrollment}
              onOpenClass={(studentId) => {
                setSelectedStudentId(studentId);
                setClassQuery("");
                setSection("classes");
              }}
            />
          </div>
        ) : section === "activity" ? (
          <div className="admin-content">
<<<<<<< HEAD
            <ActivityPanel
              entries={searchedActivityEntries ?? data?.auditLogs ?? []}
              search={activitySearch}
              onSearch={setActivitySearch}
              loading={activityLoading}
              error={activityError}
            />
=======
            <ActivityPanel entries={data?.auditLogs || []} />
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
          </div>
        ) : (
          <div className="admin-content">
            <section className="admin-panel admin-accounts-panel">
              <div className="admin-panel-heading">
                <div>
                  <h3>Tài khoản người dùng</h3>
                </div>
                <button
                  className="admin-refresh-button"
                  onClick={() => void loadDashboard()}
                >
                  <Activity size={15} /> Làm mới
                </button>
              </div>
              <div className="admin-account-toolbar">
                <label className="admin-search">
                  <Search size={17} />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Tìm theo tên, email hoặc số điện thoại"
                  />
                </label>
                <select
                  value={roleFilter}
                  onChange={(event) => setRoleFilter(event.target.value)}
                >
                  <option value="all">Tất cả vai trò</option>
                  <option value="student">Học viên</option>
                  <option value="tutor">Gia sư</option>
                  <option value="admin">Quản trị viên</option>
                </select>
              </div>
              <UserTable
                users={filteredUsers}
                savingId={savingId}
                onToggle={toggleStatus}
                emptyMessage="Không tìm thấy tài khoản phù hợp."
              />
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

function UserTable({
  users,
  savingId,
  onToggle,
  emptyMessage = "Chưa có tài khoản nào.",
}: {
  users: AdminUser[];
  savingId: string;
  onToggle: (user: AdminUser) => void;
  emptyMessage?: string;
}) {
  return (
    <div className="admin-table-wrap">
      <table className="admin-user-table">
        <thead>
          <tr>
            <th>NGƯỜI DÙNG</th>
            <th>VAI TRÒ</th>
            <th>NGÀY TẠO</th>
            <th>TRẠNG THÁI</th>
            <th>THAO TÁC</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user._id}>
              <td>
                <div className="admin-account-cell">
                  <span className="admin-avatar">
                    {user.fullName?.trim()?.charAt(0)?.toUpperCase() || "U"}
                  </span>
                  <span>
                    <strong>{user.fullName}</strong>
                    <small>{user.email}</small>
                  </span>
                </div>
              </td>
              <td>
                <span className={`admin-role-badge ${user.role}`}>
                  {roleNames[user.role]}
                </span>
              </td>
              <td>
                {user.createdAt
                  ? new Date(user.createdAt).toLocaleDateString("vi-VN")
                  : "—"}
              </td>
              <td>
                <span className={`admin-status ${user.status}`}>
                  {user.status === "blocked" ? "Đã khóa" : "Hoạt động"}
                </span>
              </td>
              <td>
                <button
                  className={`admin-row-action ${user.status === "blocked" ? "restore" : ""}`}
                  disabled={savingId === user._id || user.role === "admin"}
                  onClick={() => onToggle(user)}
                >
                  {savingId === user._id
                    ? "Đang lưu…"
                    : user.status === "blocked"
                      ? "Mở khóa"
                      : "Tạm khóa"}
                </button>
              </td>
            </tr>
          ))}
          {users.length === 0 && (
            <tr>
              <td className="admin-empty-cell" colSpan={5}>
                {emptyMessage}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
