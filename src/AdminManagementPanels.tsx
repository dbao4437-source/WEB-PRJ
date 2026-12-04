import { useState, type FormEvent } from "react";
import {
  ArrowUpRight,
<<<<<<< HEAD
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  History,
  Link2,
  Search,
=======
  ClipboardList,
  History,
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
  ShieldAlert,
} from "lucide-react";
import type {
  AdminAlert,
  AdminAuditEntry,
  AdminEnrollment,
  AdminTutor,
} from "./AdminDashboard";

type Upcoming = { enrollment: AdminEnrollment; lessonDate: string };
type Completed = {
  enrollment: AdminEnrollment;
  session: AdminEnrollment["sessions"][number];
};
type AdminUser = {
  _id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: "student" | "tutor" | "admin";
  status: "active" | "blocked";
  createdAt: string;
};

export function SessionPanel({
  upcoming,
  completed,
}: {
  upcoming: Upcoming[];
  completed: Completed[];
}) {
  return (
    <div className="admin-session-panels">
      <section className="admin-panel">
        <div className="admin-panel-heading">
          <div>
            <span className="admin-eyebrow">LỊCH 14 NGÀY TỚI</span>
            <h3>Buổi học sắp diễn ra</h3>
          </div>
          <span className="admin-count-pill">{upcoming.length} buổi</span>
        </div>
        {upcoming.length ? (
          <div className="admin-session-list">
            {upcoming.map(({ enrollment, lessonDate }) => (
              <SessionRow
                key={`${enrollment._id}-${lessonDate}`}
                enrollment={enrollment}
                lessonDate={lessonDate}
                upcoming
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title="Chưa có buổi học sắp tới"
            detail="Kiểm tra thời hạn và lịch của các lớp đang hoạt động."
          />
        )}
      </section>
      <section className="admin-panel">
        <div className="admin-panel-heading">
          <div>
            <span className="admin-eyebrow">LỊCH SỬ</span>
            <h3>Buổi học đã hoàn thành</h3>
          </div>
          <span className="admin-count-pill">{completed.length} buổi</span>
        </div>
        {completed.length ? (
          <div className="admin-session-list">
            {completed.slice(0, 60).map(({ enrollment, session }) => (
              <SessionRow
                key={`${enrollment._id}-${session.lessonDate}`}
                enrollment={enrollment}
                lessonDate={session.lessonDate}
                session={session}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title="Chưa có buổi hoàn thành"
            detail="Buổi học sẽ xuất hiện sau khi gia sư xác nhận hoàn thành."
          />
        )}
      </section>
    </div>
  );
}

function SessionRow({
  enrollment,
  lessonDate,
  upcoming,
  session,
}: {
  enrollment: AdminEnrollment;
  lessonDate: string;
  upcoming?: boolean;
  session?: AdminEnrollment["sessions"][number];
}) {
  const date = new Date(`${lessonDate}T12:00:00`);
  return (
    <article className="admin-session-row">
      <div className="admin-session-date">
        <strong>
          {date.toLocaleDateString("vi-VN", {
            day: "2-digit",
            month: "2-digit",
          })}
        </strong>
        <small>{date.toLocaleDateString("vi-VN", { weekday: "short" })}</small>
      </div>
      <div className="admin-session-info">
        <strong>
          {enrollment.subject} · {enrollment.className}
        </strong>
        <span>
          {enrollment.studentName} học với {enrollment.tutorName}
        </span>
        <small>
          {enrollment.startTime || "Chưa xếp giờ"} ·{" "}
          {enrollment.durationMinutes || 90} phút
        </small>
      </div>
      <div className="admin-session-state">
        {upcoming ? (
          enrollment.meetingLink ? (
            <a href={enrollment.meetingLink} target="_blank" rel="noreferrer">
              Mở phòng học ↗
            </a>
          ) : (
            <span className="admin-state-warning">Thiếu link phòng</span>
          )
        ) : (
          <>
            <span className="admin-state-done">Đã hoàn thành</span>
            {session?.rating ? <small>{session.rating}/5 sao</small> : null}
          </>
        )}
      </div>
    </article>
  );
}

export function TutorPanel({
  tutors,
  savingId,
  onToggle,
  onSaveCourse,
}: {
  tutors: AdminTutor[];
  savingId: string;
  onToggle: (user: AdminUser) => void;
<<<<<<< HEAD
  onSaveCourse: (id: string, settings: Pick<AdminTutor, "pricePerSession">) => Promise<void>;
}) {
  const [editingId, setEditingId] = useState("");
  const [price, setPrice] = useState("");
=======
  onSaveCourse: (id: string, settings: Pick<AdminTutor, "pricePerSession" | "sessionsPerCourse">) => Promise<void>;
}) {
  const [editingId, setEditingId] = useState("");
  const [price, setPrice] = useState("");
  const [sessions, setSessions] = useState("");
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
  const [savingCourse, setSavingCourse] = useState(false);
  const [courseError, setCourseError] = useState("");

  const editCourse = (tutor: AdminTutor) => {
    setEditingId(tutor._id);
    setPrice(tutor.pricePerSession ? String(tutor.pricePerSession) : "");
<<<<<<< HEAD
=======
    setSessions(tutor.sessionsPerCourse ? String(tutor.sessionsPerCourse) : "");
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
    setCourseError("");
  };

  const saveCourse = async (event: FormEvent<HTMLFormElement>, tutorId: string) => {
    event.preventDefault();
    setSavingCourse(true);
    setCourseError("");
    try {
<<<<<<< HEAD
      await onSaveCourse(tutorId, { pricePerSession: Number(price) });
      setEditingId("");
    } catch (error) {
      setCourseError(error instanceof Error ? error.message : "Không thể lưu học phí.");
=======
      await onSaveCourse(tutorId, { pricePerSession: Number(price), sessionsPerCourse: Number(sessions) });
      setEditingId("");
    } catch (error) {
      setCourseError(error instanceof Error ? error.message : "Không thể lưu học phí và số buổi.");
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
    } finally {
      setSavingCourse(false);
    }
  };

  return (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div>
          <h3>Danh sách gia sư</h3>
        </div>
        <span className="admin-count-pill">{tutors.length} gia sư</span>
      </div>
      {tutors.length ? (
        <div className="admin-tutor-list">
          {tutors.map((tutor) => (
            <article className="admin-tutor-row" key={tutor._id}>
              <div className="admin-avatar">
                {tutor.fullName.trim().charAt(0).toLocaleUpperCase("vi-VN") ||
                  "G"}
              </div>
              <div className="admin-tutor-info">
                <strong>{tutor.fullName}</strong>
                <span>
                  {tutor.title || tutor.major || "Chưa bổ sung chức danh"}
                  {tutor.institution ? ` · ${tutor.institution}` : ""}
                </span>
                <small>
                  {tutor.email} · {tutor.phone || "Chưa có số điện thoại"}
                </small>
                <small>
<<<<<<< HEAD
                  {tutor.pricePerSession > 0
                    ? `${tutor.pricePerSession.toLocaleString("vi-VN")} ₫/buổi`
                    : "Chưa thiết lập học phí"}
=======
                  {tutor.pricePerSession > 0 && tutor.sessionsPerCourse > 0
                    ? `${tutor.pricePerSession.toLocaleString("vi-VN")} ₫/buổi · ${tutor.sessionsPerCourse} buổi/khóa`
                    : "Chưa thiết lập học phí hoặc số buổi"}
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
                </small>
                <div className="admin-tutor-subjects">
                  {tutor.subjects.length ? (
                    tutor.subjects.map((subject) => (
                      <span key={subject}>{subject}</span>
                    ))
                  ) : (
                    <span>Chưa cập nhật chuyên môn</span>
                  )}
                </div>
              </div>
              <div className="admin-tutor-stats">
                <strong>{tutor.classCount}</strong>
                <small>lớp đang dạy</small>
                <strong>{tutor.pendingCount}</strong>
                <small>yêu cầu chờ</small>
              </div>
              <div className="admin-tutor-actions">
                <span className={`admin-status ${tutor.status}`}>
                  {tutor.status === "active" ? "Hoạt động" : "Đã khóa"}
                </span>
                <button type="button" className="admin-refresh-button" disabled={savingCourse}
                  onClick={() => editCourse(tutor)}>Chỉnh học phí</button>
                <button
                  className={`admin-row-action ${tutor.status === "blocked" ? "restore" : ""}`}
                  disabled={savingId === tutor._id}
                  onClick={() =>
                    onToggle({
                      _id: tutor._id,
                      fullName: tutor.fullName,
                      email: tutor.email,
                      phone: tutor.phone,
                      role: "tutor",
                      status: tutor.status,
                      createdAt: "",
                    })
                  }
                >
                  {savingId === tutor._id
                    ? "Đang lưu…"
                    : tutor.status === "blocked"
                      ? "Mở khóa"
                      : "Tạm khóa"}
                </button>
              </div>
              {editingId === tutor._id && (
                <form className="admin-tutor-course-form" onSubmit={(event) => void saveCourse(event, tutor._id)}>
                  <label>Học phí một buổi (VND)
                    <input type="number" min={1} step={1} required disabled={savingCourse}
                      value={price} onChange={(event) => setPrice(event.target.value)} />
                  </label>
<<<<<<< HEAD
                  <small className="admin-tutor-course-help">
                    Chỉ cần thiết lập học phí mỗi buổi. Số buổi sẽ tự tính theo lịch học và ngày kết thúc học viên chọn.
                  </small>
=======
                  <label>Số buổi trong khóa
                    <input type="number" min={1} max={500} step={1} required disabled={savingCourse}
                      value={sessions} onChange={(event) => setSessions(event.target.value)} />
                  </label>
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
                  <button className="admin-approve-button" disabled={savingCourse}>
                    {savingCourse ? "Đang lưu…" : "Lưu cấu hình"}
                  </button>
                  <button type="button" className="admin-refresh-button" disabled={savingCourse}
                    onClick={() => setEditingId("")}>Hủy</button>
                  {courseError && <p role="alert">{courseError}</p>}
                </form>
              )}
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          title="Chưa có tài khoản gia sư"
          detail="Gia sư sẽ xuất hiện sau khi đăng ký tài khoản."
        />
      )}
    </section>
  );
}

export function AlertPanel({
  alerts,
  enrollments,
  savingId,
  onDecide,
  onOpenClass,
}: {
  alerts: AdminAlert[];
  enrollments: AdminEnrollment[];
  savingId: string;
  onDecide: (
    enrollment: AdminEnrollment,
    status: "active" | "rejected",
  ) => void;
  onOpenClass: (studentId: string) => void;
}) {
<<<<<<< HEAD
  const [filter, setFilter] = useState<"all" | AdminAlert["type"]>("all");
  const filterOptions: Array<{
    id: "all" | AdminAlert["type"];
    label: string;
    count: number;
  }> = [
    { id: "all", label: "Tất cả", count: alerts.length },
    {
      id: "pending",
      label: "Chờ duyệt",
      count: alerts.filter((alert) => alert.type === "pending").length,
    },
    {
      id: "missing-link",
      label: "Thiếu link",
      count: alerts.filter((alert) => alert.type === "missing-link").length,
    },
    {
      id: "missing-schedule",
      label: "Thiếu lịch",
      count: alerts.filter((alert) => alert.type === "missing-schedule").length,
    },
  ];
  const visibleAlerts =
    filter === "all"
      ? alerts
      : alerts.filter((alert) => alert.type === filter);

  return (
    <section className="admin-panel admin-alerts-panel">
=======
  return (
    <section className="admin-panel">
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
      <div className="admin-panel-heading">
        <div>
          <span className="admin-eyebrow">CẦN QUẢN TRỊ VIÊN XỬ LÝ</span>
          <h3>Cảnh báo hệ thống</h3>
<<<<<<< HEAD
          <p>Ưu tiên xử lý yêu cầu chờ duyệt và lớp đang thiếu thông tin.</p>
        </div>
        <span className="admin-count-pill warning">{alerts.length} cần xử lý</span>
      </div>
      {alerts.length ? (
        <>
          <div className="admin-alert-filters" aria-label="Lọc loại cảnh báo">
            {filterOptions.map((option) => (
              <button
                type="button"
                key={option.id}
                className={`${option.id} ${filter === option.id ? "active" : ""}`}
                aria-pressed={filter === option.id}
                onClick={() => setFilter(option.id)}
              >
                {option.label}
                <span>{option.count}</span>
              </button>
            ))}
          </div>
          {visibleAlerts.length ? (
            <div className="admin-alert-list">
              {visibleAlerts.map((alert) => {
=======
          <p>Yêu cầu chờ duyệt, lớp thiếu link phòng hoặc đang thiếu lịch.</p>
        </div>
        <span className="admin-count-pill warning">{alerts.length} mục</span>
      </div>
      {alerts.length ? (
        <div className="admin-alert-list">
          {alerts.map((alert) => {
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
            const enrollment = enrollments.find(
              (item) => item._id === alert.enrollmentId,
            );
            return (
<<<<<<< HEAD
              <article className={`admin-alert-item ${alert.type}`} key={alert.id}>
                <span className={`admin-alert-icon ${alert.type}`}>
                  {alert.type === "pending" ? (
                    <ClipboardCheck size={17} />
                  ) : alert.type === "missing-link" ? (
                    <Link2 size={17} />
                  ) : alert.type === "missing-schedule" ? (
                    <CalendarDays size={17} />
                  ) : (
                    <ShieldAlert size={17} />
                  )}
                </span>
                <div className="admin-alert-copy">
                  <span className={`admin-alert-type ${alert.type}`}>
                    {alert.type === "pending"
                      ? "Chờ duyệt"
                      : alert.type === "missing-link"
                        ? "Thiếu link phòng"
                        : "Thiếu lịch học"}
                  </span>
=======
              <article className="admin-alert-item" key={alert.id}>
                <span className={`admin-alert-icon ${alert.type}`}>
                  <ShieldAlert size={17} />
                </span>
                <div className="admin-alert-copy">
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
                  <strong>{alert.title}</strong>
                  <small>{alert.detail}</small>
                </div>
                {alert.type === "pending" && enrollment ? (
                  <div className="admin-alert-actions">
                    <button
                      className="admin-approve-button"
                      disabled={savingId === enrollment._id}
                      onClick={() => onDecide(enrollment, "active")}
                    >
                      Duyệt
                    </button>
                    <button
                      className="admin-reject-button"
                      disabled={savingId === enrollment._id}
                      onClick={() => onDecide(enrollment, "rejected")}
                    >
                      Từ chối
                    </button>
                  </div>
                ) : (
                  <button
<<<<<<< HEAD
                    className="admin-alert-open"
=======
                    className="admin-text-button"
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
                    onClick={() => onOpenClass(alert.studentId)}
                  >
                    Mở lớp <ArrowUpRight size={14} />
                  </button>
                )}
              </article>
            );
          })}
<<<<<<< HEAD
            </div>
          ) : (
            <div className="admin-alert-filter-empty">
              <ShieldAlert size={20} />
              <strong>Không có cảnh báo thuộc nhóm này</strong>
              <span>Chọn loại cảnh báo khác để tiếp tục kiểm tra.</span>
            </div>
          )}
        </>
=======
        </div>
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
      ) : (
        <EmptyState
          title="Không có cảnh báo cần xử lý"
          detail="Các yêu cầu và lớp học hiện đã đủ thông tin."
        />
      )}
    </section>
  );
}

<<<<<<< HEAD
export function ActivityPanel({
  entries,
  search,
  onSearch,
  loading,
  error,
}: {
  entries: AdminAuditEntry[];
  search: string;
  onSearch: (value: string) => void;
  loading: boolean;
  error: string;
}) {
=======
export function ActivityPanel({ entries }: { entries: AdminAuditEntry[] }) {
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
  return (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div>
          <h3>Lịch sử thao tác quản trị</h3>
        </div>
        <span className="admin-count-pill">{entries.length} thao tác</span>
      </div>
<<<<<<< HEAD
      <label className="admin-search admin-activity-search">
        <Search size={17} />
        <input
          type="search"
          value={search}
          maxLength={100}
          onChange={(event) => onSearch(event.target.value)}
          placeholder="Tìm theo tên học viên hoặc tên lớp"
          aria-label="Tìm lịch sử theo tên học viên hoặc tên lớp"
        />
      </label>
      {error && <p className="admin-activity-error" role="alert">{error}</p>}
      {loading ? (
        <p className="admin-activity-status" role="status">Đang tìm trong lịch sử thao tác…</p>
      ) : entries.length ? (
=======
      {entries.length ? (
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
        <div className="admin-activity-list">
          {entries.map((entry) => (
            <article className="admin-activity-row" key={entry._id}>
              <span className="admin-activity-mark">
                <History size={16} />
              </span>
              <div>
                <strong>{entry.details}</strong>
                <span>
                  {entry.targetLabel} · {entry.actorName}
                </span>
                <small>
                  {new Date(entry.createdAt).toLocaleString("vi-VN")}
                </small>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
<<<<<<< HEAD
          title={search.trim() ? "Không tìm thấy lịch sử phù hợp" : "Chưa có lịch sử thao tác"}
          detail={search.trim()
            ? "Thử tìm bằng tên học viên hoặc tên lớp khác."
            : "Các thay đổi của admin sẽ được lưu lại tại đây."}
=======
          title="Chưa có lịch sử thao tác"
          detail="Các thay đổi của admin sẽ được lưu lại tại đây."
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
        />
      )}
    </section>
  );
}

function EmptyState({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="admin-class-empty">
      <ClipboardList size={24} />
      <strong>{title}</strong>
      <span>{detail}</span>
    </div>
  );
}
