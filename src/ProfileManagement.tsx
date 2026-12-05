import React, { useEffect, useState } from "react";
import { User, Shield, Award, Trash2, Save } from "lucide-react";
import "./StudentDashboard.css"; // Dùng chung file CSS thiết kế hệ thống

export default function ProfileManagement() {
  // Giả lập lấy role của user từ localStorage (ví dụ: 'tutor', 'student', hoặc 'admin')
  const role = localStorage.getItem("role") || "tutor";

  // State cho thông tin cá nhân của User / Gia sư
  const [profile, setProfile] = useState({ name: "", email: "", phone: "", degrees: "", subjects: "", bio: "" });
  const [usersList, setUsersList] = useState<Array<{ _id: string; name: string; email: string; role: string; status: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const loadData = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        setError("Your session has expired. Please sign in again.");
        setLoading(false);
        return;
      }
      try {
        const endpoint = role === "admin"
          ? "https://web-prj-2eg8.onrender.com/api/auth/admin/dashboard"
          : "https://web-prj-2eg8.onrender.com/api/auth/profile";
        const response = await fetch(endpoint, { headers: { Authorization: `Bearer ${token}` } });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "Could not load data.");
        if (role === "admin") {
          setUsersList((result.data?.users || []).map((user: { _id: string; fullName: string; email: string; role: string; status?: string }) => ({
            _id: user._id, name: user.fullName, email: user.email, role: user.role, status: user.status || "active",
          })));
        } else {
          const user = result.data;
          setProfile({
            name: user.fullName || "", email: user.email || "", phone: user.phone || "",
            degrees: user.educationLevel || "",
            subjects: Array.isArray(user.subjectsTaught) ? user.subjectsTaught.join(", ") : user.subjectsTaught || "",
            bio: user.bio || "",
          });
        }
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Could not load data.");
      } finally {
        setLoading(false);
      }
    };
    void loadData();
  }, [role]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setFeedback("");
    try {
      const response = await fetch("https://web-prj-2eg8.onrender.com/api/auth/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token")}` },
        body: JSON.stringify({
          fullName: profile.name,
          phone: profile.phone,
          educationLevel: profile.degrees,
          subjectsTaught: profile.subjects.split(",").map((subject) => subject.trim()).filter(Boolean),
          bio: profile.bio,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Could not update profile.");
      setFeedback(result.message || "Profile updated.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not update profile.");
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!window.confirm("Delete this account permanently?")) return;
    setError("");
    setFeedback("");
    try {
      const response = await fetch(`https://web-prj-2eg8.onrender.com/api/auth/admin/${userId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Could not delete account.");
      setUsersList((users) => users.filter((user) => user._id !== userId));
      setFeedback(result.message || "Account deleted.");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Could not delete account.");
    }
  };
  return (
    <div className="student-dashboard" style={{ padding: "30px" }}>
      {loading && <p>Loading profile and account data...</p>}
      {error && <p role="alert" style={{ color: "#b91c1c" }}>{error}</p>}
      {feedback && <p role="status" style={{ color: "#15803d" }}>{feedback}</p>}
      {/* BANNER TIÊU ĐỀ */}
      <div className="student-banner" style={{ marginBottom: "24px" }}>
        <span className="banner-tag">
          <User size={13} style={{ marginRight: "4px" }} /> Quản trị hệ thống
        </span>
        <h1>Màn hình 2: Quản lý Hồ sơ & Tài khoản</h1>
        <p>
          {role === "admin"
            ? "Khu vực dành cho Quản trị viên: Quản lý, phân quyền và kiểm soát danh sách người dùng."
            : "Cập nhật thông tin cá nhân, bằng cấp chuyên môn và môn học giảng dạy của bạn."}
        </p>
      </div>

      {/* GIAO DIỆN 1: DÀNH CHO GIA SƯ / HỌC VIÊN CẬP NHẬT HỒ SƠ */}
      {role !== "admin" && (
        <div
          style={{
            background: "#FFFFFF",
            padding: "30px",
            borderRadius: "20px",
            border: "1px solid #FEF08A",
            boxShadow: "0 4px 15px rgba(234,179,8,0.05)",
          }}
        >
          <h2
            style={{
              color: "#3D2B0F",
              marginBottom: "20px",
              fontSize: "20px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <Award size={20} color="#CA8A04" /> Cập nhật Hồ sơ cá nhân & Chuyên
            môn
          </h2>

          <form
            onSubmit={handleUpdateProfile}
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "20px",
            }}
          >
            <div className="form-group">
              <label>Họ và tên</label>
              <input
                type="text"
                className="form-input"
                value={profile.name}
                onChange={(e) =>
                  setProfile({ ...profile, name: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label>Email liên hệ</label>
              <input
                type="email"
                className="form-input"
                value={profile.email}
                disabled
                style={{ background: "#FEFCF0" }}
              />
            </div>

            <div className="form-group">
              <label>Số điện thoại</label>
              <input
                type="text"
                className="form-input"
                value={profile.phone}
                onChange={(e) =>
                  setProfile({ ...profile, phone: e.target.value })
                }
              />
            </div>

            {/* Riêng Gia sư có thêm trường cập nhật bằng cấp & môn dạy */}
            <div className="form-group">
              <label>Bằng cấp / Học hàm (Dành cho Gia sư)</label>
              <input
                type="text"
                className="form-input"
                value={profile.degrees}
                onChange={(e) =>
                  setProfile({ ...profile, degrees: e.target.value })
                }
                placeholder="VD: Thạc sĩ Toán học..."
              />
            </div>

            <div className="form-group" style={{ gridColumn: "span 2" }}>
              <label>Môn dạy chuyên sâu</label>
              <input
                type="text"
                className="form-input"
                value={profile.subjects}
                onChange={(e) =>
                  setProfile({ ...profile, subjects: e.target.value })
                }
                placeholder="VD: Toán học, Lý, Hóa..."
              />
            </div>

            <div className="form-group" style={{ gridColumn: "span 2" }}>
              <label>Đoạn giới thiệu ngắn (Bio)</label>
              <textarea
                className="form-input"
                rows={3}
                value={profile.bio}
                onChange={(e) =>
                  setProfile({ ...profile, bio: e.target.value })
                }
                style={{ resize: "vertical" }}
              />
            </div>

            <div style={{ gridColumn: "span 2" }}>
              <button
                type="submit"
                className="btn-submit"
                style={{
                  width: "auto",
                  padding: "12px 24px",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Save size={16} /> Lưu thay đổi hồ sơ
              </button>
            </div>
          </form>
        </div>
      )}

      {/* GIAO DIỆN 2: DÀNH CHO ADMIN QUẢN LÝ DANH SÁCH TÀI KHOẢN & XÓA USER */}
      {role === "admin" && (
        <div
          style={{
            background: "#FFFFFF",
            padding: "30px",
            borderRadius: "20px",
            border: "1px solid #FEF08A",
            boxShadow: "0 4px 15px rgba(234,179,8,0.05)",
          }}
        >
          <h2
            style={{
              color: "#3D2B0F",
              marginBottom: "20px",
              fontSize: "20px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <Shield size={20} color="#CA8A04" /> Quản lý danh sách tài khoản hệ
            thống (`DELETE /api/auth/admin/:id`)
          </h2>

          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                textAlign: "left",
                fontSize: "14px",
              }}
            >
              <thead>
                <tr
                  style={{
                    background: "#FFFBEB",
                    color: "#854D0E",
                    borderBottom: "2px solid #FEF08A",
                  }}
                >
                  <th style={{ padding: "12px" }}>Họ tên</th>
                  <th style={{ padding: "12px" }}>Email</th>
                  <th style={{ padding: "12px" }}>Vai trò</th>
                  <th style={{ padding: "12px" }}>Trạng thái</th>
                  <th style={{ padding: "12px", textAlign: "center" }}>
                    Hành động Admin
                  </th>
                </tr>
              </thead>
              <tbody>
                {usersList.map((u) => (
                  <tr key={u._id} style={{ borderBottom: "1px solid #F3E4B5" }}>
                    <td
                      style={{
                        padding: "12px",
                        fontWeight: "600",
                        color: "#3D2B0F",
                      }}
                    >
                      {u.name}
                    </td>
                    <td style={{ padding: "12px", color: "#713F12" }}>
                      {u.email}
                    </td>
                    <td style={{ padding: "12px" }}>
                      <span
                        className={`tag-${u.role === "tutor" ? "purple" : "yellow"}`}
                        style={{
                          padding: "4px 10px",
                          borderRadius: "99px",
                          fontSize: "11px",
                          fontWeight: 700,
                        }}
                      >
                        {u.role.toUpperCase()}
                      </span>
                    </td>
                    <td
                      style={{
                        padding: "12px",
                        color: u.status === "blocked" ? "#E11D48" : "#10B981",
                        fontWeight: 600,
                      }}
                    >
                      {u.status === "blocked" ? "\u0110\u00e3 kh\u00f3a" : "Ho\u1ea1t \u0111\u1ed9ng"}
                    </td>
                    <td
                      style={{
                        padding: "12px",
                        textAlign: "center",
                        display: "flex",
                        gap: "8px",
                        justifyContent: "center",
                      }}
                    >
                      {/* Nút xóa user khớp với endpoint DELETE /api/auth/admin/:id */}
                      <button
                        onClick={() => handleDeleteUser(u._id)}
                        style={{
                          background: "#FFF1F2",
                          color: "#E11D48",
                          border: "1px solid #FECDD3",
                          padding: "6px 12px",
                          borderRadius: "8px",
                          cursor: "pointer",
                          fontWeight: 600,
                          display: "flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                      >
                        <Trash2 size={14} /> Xóa tài khoản
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
