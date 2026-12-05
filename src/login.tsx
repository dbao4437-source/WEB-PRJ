import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import "./login.css";

export default function Login() {
  const [email, setEmail] = useState("");
  const [success, setSuccess] = useState(" ");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch("https://web-prj-2eg8.onrender.com/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();

      if (response.ok) {
        setSuccess("Đăng ký thành công! Đang chuyển hướng về trang chủ...");
        localStorage.setItem("token", data.token);
        localStorage.setItem("role", data.user.role); // Lưu token (nếu backend trả về token khi đăng ký)
        localStorage.setItem("userId", data.user.id);
        localStorage.setItem("userName", data.user.fullName);
        localStorage.setItem("userEmail", data.user.email);
        setTimeout(() => {
          navigate("/"); // Chuyển hướng về trang chủ
        }, 1500);
      } else {
        setError(data.message || "Đăng ký thất bại");
      }
    } catch (err) {
      setError("Lỗi kết nối đến server!");
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        {/* CỘT TRÁI: Màu Vàng kết hợp Trắng chủ đạo */}
        <div className="login-left">
          <div>
            <div className="brand-logo">
              <div className="logo-box">T</div>
              <span className="brand-name">TutorCenter</span>
            </div>

            <h1>Học cùng gia sư</h1>
            <p>Tìm gia sư theo môn, đặt lịch và theo dõi lớp học.</p>
          </div>
        </div>

        {/* CỘT PHẢI: Form Đăng nhập */}
        <div className="login-right">
          <div className="form-header">
            <h2>Đăng nhập</h2>
            <Link to="/" className="back-link">
              ← Trang chủ
            </Link>
          </div>

          <div className="tab-switch">
            <button className="tab-active">Đăng nhập</button>
            <Link to="/register" className="tab-inactive">
              Đăng ký
            </Link>
          </div>

          {success.trim() && <div className="success-message">{success}</div>}
          {error && <div className="error-message">{error}</div>}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                placeholder="email@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="form-input"
                style={{ color: "#000000", backgroundColor: "#ffffff" }}
              />
            </div>

            <div className="form-group">
              <div className="label-flex">
                <label>Mật khẩu</label>
                <a href="#" className="forgot-pass">
                  Quên mật khẩu?
                </a>
              </div>
              <input
                type="password"
                placeholder="Nhập mật khẩu"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="form-input"
              />
            </div>

            <button type="submit" className="btn-submit">
              Đăng nhập
            </button>
          </form>

          <p className="register-redirect">
            Bạn chưa có tài khoản?{" "}
            <Link to="/register" className="register-link">
              Đăng ký ngay
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
