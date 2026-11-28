# TutorCenter — Tìm gia sư & đăng ký 1 kèm 1

Frontend giữ cách tổ chức TypeScript, React Router và giao diện vàng kem của nhánh `LongNhat`; bộ lọc và dữ liệu booking dùng chung Zustand. API chạy Express/Mongoose trong `server/`.

## Chạy dự án

1. Cài frontend từ thư mục gốc: `npm install` rồi `npm run dev`.
2. Tạo `server/.env` dựa trên `server/.env.example`, đặt `JWT_SECRET` riêng và cấu hình `MONGODB_URI`.
3. Trong `server/`, chạy `npm install` rồi `npm run dev`.
4. Đăng ký tài khoản với vai trò gia sư, mở **Hồ sơ dạy học** để nhập môn/cấp lớp, giá, hình thức và khung giờ. Học viên đăng ký rồi gửi yêu cầu từ trang **Tìm gia sư**.

Vite chuyển tiếp `/api` sang `http://localhost:5000`; có thể đổi backend bằng `VITE_API_URL`.

## API chính

- `GET /api/tutors`: nhận bộ lọc `keyword` (hoặc `q`/`search`), `subject`, `grade` (hoặc `level`), `area` (hoặc `location`), `format` (hoặc `mode`), `day`, `shift` và `sort` (`fee-asc`, `fee-desc`, `rating-desc`, `rating-asc`, `experience-desc`). Phân trang dùng `page` (mặc định `1`) và `limit` (mặc định `10`, tối đa `50`).
- Kết quả `GET /api/tutors` có dạng `{ data: [...], total, page, limit, totalPages }`. `total` là tổng gia sư khớp mọi bộ lọc, không chỉ số dòng của trang hiện tại.
- `GET /api/tutors/:id`: xem hồ sơ công khai của một gia sư.
- `GET /api/admin/tutors?page=1&limit=10`: danh sách gia sư cho admin, phân trang theo cùng cấu trúc trả về; cần JWT admin.
- `POST /api/admin/tutors`, `PUT /api/admin/tutors/:id`, `DELETE /api/admin/tutors/:id`: quản lý hồ sơ gia sư; chỉ admin.
- `POST /api/bookings`: tạo yêu cầu `pending`; cần JWT học viên.
- `GET /api/bookings?status=pending|approved|rejected`: danh sách theo quyền tài khoản.
- `PATCH /api/bookings/:id/approve` và `/reject`: chỉ admin hoặc gia sư được phân công.
- `POST /api/auth/register`, `POST /api/auth/login`, `GET/PUT /api/auth/profile`.

## Dữ liệu lịch

`User` lưu `subjectsTaught`, `gradeLevels`, `hourlyRate`, `location`, `teachingModes` và `weeklyAvailability: [{ dayOfWeek, timeSlot, isBooked }]`. `dayOfWeek` dùng `0` cho Chủ Nhật, `1–6` cho Thứ 2 đến Thứ 7. `Booking` tham chiếu `studentId` và `tutorId`, lưu môn, cấp lớp, hình thức, ngày, ca và trạng thái `pending | approved | rejected`. Chỉ lịch `approved` chiếm slot chính thức. Kiểm tra duyệt dò lịch của cả học viên và gia sư; unique partial indexes chống hai yêu cầu đồng thời chiếm cùng lịch.

Vai trò `admin` được quản trị ngoài luồng đăng ký công khai; API không cho người dùng tự đăng ký quyền admin.

## Dữ liệu mẫu

`node seed.js` nạp 20 gia sư mẫu cùng tài khoản quản trị và học viên thử nghiệm. Mật khẩu mẫu dùng cho môi trường local: `Admin123!`, `Student123!`, `Tutor123!`; có thể thay bằng các biến `SEED_ADMIN_PASSWORD`, `SEED_STUDENT_PASSWORD`, `SEED_TUTOR_PASSWORD` trong `server/.env`. Không dùng các mật khẩu này cho dịch vụ thật.
