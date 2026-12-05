import React, { useEffect, useRef, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import "./login.css";

type AuthNotice = {
  type: "success" | "error";
  text: string;
};

export default function Register() {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    role: "student", // Mặc định là học viên
  });
  const [notice, setNotice] = useState<AuthNotice | null>(null);
  const redirectTimerRef = useRef<number | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (notice?.type === "error") {
      setNotice(null);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (redirectTimerRef.current !== null) {
      window.clearTimeout(redirectTimerRef.current);
      redirectTimerRef.current = null;
    }
    setNotice(null);

    if (formData.password !== formData.confirmPassword) {
      setNotice({ type: "error", text: "Mật khẩu nhập lại không khớp!" });
      return;
    }

    try {
      const response = await fetch("https://web-prj-2eg8.onrender.com/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: formData.fullName,
          email: formData.email,
          phone: formData.phone,
          password: formData.password,
          role: formData.role,
        }),
      });
      const data = await response.json();

      if (response.ok) {
        setNotice({
          type: "success",
          text: "Đăng ký thành công! Đang chuyển hướng về trang chủ...",
        });
        localStorage.setItem("token", data.token);
        localStorage.setItem("role", data.user.role);
        localStorage.setItem("userId", data.user.id);
        localStorage.setItem("userName", data.user.fullName);
        localStorage.setItem("userEmail", data.user.email);
        redirectTimerRef.current = window.setTimeout(() => {
          navigate("/"); // Chuyển hướng về trang chủ
        }, 1500);
      } else {
        setNotice({ type: "error", text: data.message || "Đăng ký thất bại" });
      }
    } catch (err) {
      setNotice({ type: "error", text: "Lỗi kết nối đến server!" });
    }
  };

  return (
    <div className="login-container">
      <div className="login-card" style={{ maxWidth: "950px" }}>
        {/* CỘT TRÁI: Tông màu Vàng & Trắng chủ đạo */}
        <div className="login-left">
          <div>
            <div className="brand-logo">
              <div className="logo-box">
                <img src="/logos/logo.png" alt="NHB Education" className="logo-box-img" />
              </div>
              <span className="brand-name">NHB Education</span>
            </div>

            <h1>Tham gia NHB Education</h1>
            <p>Tạo tài khoản học viên để đăng ký lớp hoặc tài khoản gia sư để nhận lớp.</p>
          </div>
        </div>

        {/* CỘT PHẢI: Form Đăng ký */}
        <div
          className="login-right"
          style={{
            display: "flex",
            flexDirection: "column",
            height: "100%",
            padding: "36px 48px",
          }}
        >
          {/* Phần tiêu đề và tab cố định không bị trôi */}
          <div>
            <div className="form-header" style={{ marginBottom: "16px" }}>
              <h2>Đăng ký</h2>
              <Link to="/" className="back-link">
                ← Trang chủ
              </Link>
            </div>

            {/* Tab chuyển đổi */}
            <div className="tab-switch" style={{ marginBottom: "16px" }}>
              <Link
                to="/login"
                className="tab-inactive"
                onClick={() => setNotice(null)}
              >
                Đăng nhập
              </Link>
              <button type="button" className="tab-active">Đăng ký</button>
            </div>

          </div>

          {/* Phần nội dung form có thanh cuộn riêng nếu dài */}
          <div
            style={{
              flex: 1,
              overflowY: "auto",
              paddingRight: "4px",
              maxHeight: "420px",
            }}
          >
            {notice && (
              <div
                className={notice.type === "success" ? "success-message" : "error-message"}
                role={notice.type === "error" ? "alert" : "status"}
              >
                {notice.text}
              </div>
            )}

            <form onSubmit={handleRegister}>
              <div className="form-group">
                <label>Họ và tên</label>
                <input
                  type="text"
                  name="fullName"
                  placeholder="Nguyễn Văn A"
                  value={formData.fullName}
                  onChange={handleChange}
                  required
                  className="form-input"
                  style={{ color: "#000000", backgroundColor: "#ffffff" }}
                />
              </div>

              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  name="email"
                  placeholder="email@gmail.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="form-input"
                  style={{ color: "#000000", backgroundColor: "#ffffff" }}
                />
              </div>

              <div className="form-group">
                <label>Số điện thoại</label>
                <input
                  type="text"
                  name="phone"
                  placeholder="09xx xxx xxx"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                  className="form-input"
                  style={{ color: "#000000", backgroundColor: "#ffffff" }}
                />
              </div>

              <div className="form-group">
                <label>Vai trò của bạn</label>
                <select
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  className="form-input"
                  style={{ color: "#000000", backgroundColor: "#ffffff" }}
                >
                  <option value="student">Học viên / Phụ huynh</option>
                  <option value="tutor">Gia sư</option>
                </select>
              </div>

              <div className="form-group">
                <label>Mật khẩu</label>
                <input
                  type="password"
                  name="password"
                  placeholder="Nhập mật khẩu"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  className="form-input"
                  style={{ color: "#000000", backgroundColor: "#ffffff" }}
                />
              </div>

              <div className="form-group">
                <label>Nhập lại mật khẩu</label>
                <input
                  type="password"
                  name="confirmPassword"
                  placeholder="Nhập lại mật khẩu"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
                  className="form-input"
                  style={{ color: "#000000", backgroundColor: "#ffffff" }}
                />
              </div>

              <button
                type="submit"
                className="btn-submit"
                style={{ marginTop: "12px" }}
              >
                Tạo tài khoản
              </button>
            </form>

            <p
              className="register-redirect"
              style={{ marginTop: "16px", marginBottom: "8px" }}
            >
              Bạn đã có tài khoản?{" "}
              <Link to="/login" className="register-link">
                Đăng nhập ngay
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
