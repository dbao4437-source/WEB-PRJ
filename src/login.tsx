import React, { useEffect, useRef, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import "./login.css";

type AuthNotice = {
  type: "success" | "error";
  text: string;
};

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (redirectTimerRef.current !== null) {
      window.clearTimeout(redirectTimerRef.current);
      redirectTimerRef.current = null;
    }
    setNotice(null);

    try {
      const response = await fetch("https://web-prj-2eg8.onrender.com/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();

      if (response.ok) {
        setNotice({
          type: "success",
          text: "Đăng nhập thành công! Đang chuyển hướng về trang chủ...",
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
        setNotice({
          type: "error",
          text: data.message || "Đăng nhập thất bại",
        });
      }
    } catch (err) {
      setNotice({
        type: "error",
        text: "Lỗi kết nối đến server!",
      });
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        {/* CỘT TRÁI: Màu Vàng kết hợp Trắng chủ đạo */}
        <div className="login-left">
          <div>
            <div className="brand-logo">
              <div className="logo-box">
                <img src="/logos/logo.png" alt="NHB Education" className="logo-box-img" />
              </div>
              <span className="brand-name">NHB Education</span>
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
            <button type="button" className="tab-active">Đăng nhập</button>
            <Link
              to="/register"
              className="tab-inactive"
              onClick={() => setNotice(null)}
            >
              Đăng ký
            </Link>
          </div>

          {notice && (
            <div
              className={notice.type === "success" ? "success-message" : "error-message"}
              role={notice.type === "error" ? "alert" : "status"}
            >
              {notice.text}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                placeholder="email@gmail.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (notice?.type === "error") setNotice(null);
                }}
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
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (notice?.type === "error") setNotice(null);
                }}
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
