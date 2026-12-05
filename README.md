# NHB Education — Hệ thống Quản lý Gia sư & Kết nối Học viên

NHB Education là ứng dụng web full-stack (React + TypeScript + Vite ở frontend; Express + MongoDB/Mongoose ở backend) hỗ trợ kết nối học viên/phụ huynh, gia sư và quản trị viên trung tâm.

## Tính năng chính

- **Trang chủ & Tổng quan**: Giới thiệu trung tâm, danh sách đối tác học thuật và thanh trượt **Đội ngũ gia sư** đồng bộ trực tiếp từ cơ sở dữ liệu.
- **Tìm kiếm & Hồ sơ gia sư**: Bộ lọc theo từ khóa, môn học, cấp lớp, khu vực, hình thức dạy, lịch rảnh và sắp xếp theo học phí/đánh giá/kinh nghiệm; trang chi tiết hồ sơ `/tutors/:id`.
- **Không gian Học viên**: Đăng ký học theo lịch rảnh gia sư (tự động tính học phí theo giờ/buổi và tổng khóa học), theo dõi lịch học hàng tuần, lớp học của tôi, thanh toán học phí qua QR và tải tài liệu lớp học.
- **Không gian Gia sư**: Quản lý yêu cầu học, danh sách lớp (bao gồm lớp chờ duyệt, chờ thanh toán và đang dạy), lịch dạy tuần, hoàn thành/đánh giá buổi học, xin hủy/dạy bù, gửi tài liệu lớp học, cập nhật hồ sơ cá nhân & bảng lịch rảnh hàng tuần.
- **Không gian Quản trị viên**: Thống kê doanh thu, duyệt đăng ký lớp, xác nhận chuyển khoản học phí, ghi nhận trả lương gia sư, cấu hình QR thanh toán, khóa/mở tài khoản và nhật ký thao tác (audit log).

## Yêu cầu môi trường

- **Node.js** >= 18 (khuyến nghị Node.js 20+)
- **npm** >= 9
- **MongoDB** (MongoDB Atlas hoặc MongoDB local tại `mongodb://127.0.0.1:27017`)

## Cài đặt

Cài đặt dependencies cho cả **frontend** (thư mục gốc) và **backend**:

```bash
# 1. Cài đặt thư viện frontend
npm install

# 2. Cài đặt thư viện backend
cd backend
npm install
cd ..
```

## Cấu hình biến môi trường (`.env`)

Tạo file `backend/.env` (dựa theo `backend/.env.example`):

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/tutor_center
JWT_SECRET=replace-with-a-long-random-secret

# Tùy chọn — chỉ cần nếu bật thông báo đẩy trình duyệt (Web Push)
# Tạo cặp khóa bằng lệnh: npx web-push generate-vapid-keys
VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=mailto:admin@example.com
```

Nếu dùng script tạo tài khoản Admin (`npm run admin:create`), bổ sung thêm các biến sau vào `backend/.env` (hoặc `.env` ở thư mục gốc):

```env
ADMIN_EMAIL=admin@nhbeducation.vn
ADMIN_PASSWORD=MatKhauManhItNhat8KyTu
ADMIN_NAME=Quản trị viên
```

> Lưu ý: Không commit các file `.env`, `node_modules/`, `dist/` hoặc file upload trong `backend/uploads/` lên Git.

## Tạo hoặc cấp quyền tài khoản Quản trị (Admin)

Sau khi đã cấu hình `MONGO_URI`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, chạy lệnh ở thư mục gốc:

```bash
npm run admin:create
```

Script `backend/scripts/createAdmin.js` sẽ tạo mới tài khoản admin nếu `ADMIN_EMAIL` chưa tồn tại, hoặc nâng cấp tài khoản hiện có lên `role: 'admin'`.

## Cách chạy dự án

Mở 2 terminal riêng biệt:

**Terminal 1 — Chạy Backend (mặc định port `5000`):**

```bash
cd backend
npm start
```

Hoặc chạy chế độ tự reload khi sửa code:

```bash
cd backend
npm run dev
```

**Terminal 2 — Chạy Frontend (mặc định port `5173`):**

```bash
npm run dev
```

Truy cập ứng dụng tại: `http://localhost:5173`

## Build & Kiểm thử

- **Build production frontend:**
  ```bash
  npm run build
  npm run preview
  ```
- **Chạy kiểm tra lint:**
  ```bash
  npm run lint
  ```
- **Chạy unit test backend** (không cần database thật):
  ```bash
  node --test backend/test/tutorService.unit.test.js
  ```
- **Chạy integration test học phí/lương** (yêu cầu MongoDB local đang chạy ở `127.0.0.1:27017`):
  ```bash
  node --test backend/test/tuition.integration.test.js
  ```
