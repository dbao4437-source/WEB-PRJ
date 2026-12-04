# TutorCenter — Tìm gia sư và đăng ký học 1 kèm 1

Frontend dùng React, Vite, React Router và Zustand. Backend dùng Express, Mongoose và JWT. Giao diện chính giữ tông vàng/kem.

## Chạy dự án

1. Ở thư mục gốc, cài và chạy frontend: `npm install`, sau đó `npm run dev`.
2. Tạo `server/.env` từ `server/.env.example`. Tự điền `MONGODB_URI` và `JWT_SECRET`; không chia sẻ hoặc commit file này.
3. Mở terminal tại `server/`, cài backend bằng `npm install`.
4. Kiểm tra dữ liệu seed trước mà không kết nối hoặc thay đổi database bằng `node seed.js --validate-only`.
5. Nạp dữ liệu mẫu bằng `node seed.js`, rồi chạy backend bằng `npm run dev`.

Seed tạo/cập nhật 24 gia sư, tài khoản admin và học viên mẫu bằng upsert theo email đăng nhập và liên kết `userId`. Seed **không xóa các document hiện có**. Sau khi preflight hợp lệ, seed chỉ có thể bỏ index ghép cũ `subjects/grades/areas` nếu còn tồn tại; các index khác không bị xóa.

Mật khẩu seed có thể đặt bằng `SEED_ADMIN_PASSWORD`, `SEED_TUTOR_PASSWORD` và `SEED_STUDENT_PASSWORD` trong `server/.env`. Nếu bỏ trống, seed dùng mật khẩu demo local được ghi ở phần dữ liệu mẫu bên dưới; không dùng các giá trị đó trong môi trường thật.

Vite proxy `/api` tới `http://localhost:5000`; có thể đổi bằng `VITE_API_URL`.

## API chính

- `GET /api/tutors`: bộ lọc `keyword` (cũng nhận `q`/`search`), `subject`, `grade` (cũng nhận `level`), `area` (cũng nhận `location`), `format` (cũng nhận `mode`), `day`, `shift`, `sort`.
- Giá trị `sort`: `fee-asc`, `fee-desc`, `rating-desc`, `rating-asc`, `experience-desc`; mặc định sắp xếp theo thời gian tạo và `_id`.
- Phân trang danh sách công khai: `page` mặc định `1`; `limit` mặc định `10`, tối đa `50`. Giá trị không phải số nguyên dương, không an toàn hoặc `limit` lớn hơn `50` trở về mặc định tương ứng. Frontend trang `/tutors` dùng `limit` `9` (lưới 3×3), còn API mặc định `10`.
- Kết quả `GET /api/tutors` có dạng `{ "data": [], "total": 0, "page": 1, "limit": 10, "totalPages": 0 }`. `total` được đếm bằng cùng điều kiện lọc với danh sách.
- `GET /api/tutors/:id`: hồ sơ công khai của gia sư.
- `GET /api/admin/tutors?page=1&limit=10`: danh sách gia sư cho admin, dùng cùng cấu trúc phân trang; cần JWT admin.
- `POST /api/admin/tutors`, `PUT /api/admin/tutors/:id`, `DELETE /api/admin/tutors/:id`: quản lý gia sư; chỉ admin.
- `POST /api/bookings`: tạo yêu cầu học `pending`; cần JWT học viên.
- `GET /api/bookings?status=pending|accepted|rejected`: danh sách theo quyền tài khoản.
- `PATCH /api/bookings/:id/approve` và `/reject`: admin hoặc gia sư được phân công xử lý yêu cầu. Trạng thái lưu trong database và trả về API là `pending | accepted | rejected`.
- `POST /api/auth/register`, `POST /api/auth/login`, `GET/PUT /api/auth/profile`: xác thực và hồ sơ tài khoản.

## Dữ liệu lịch

Lịch rảnh nằm ở `Tutor.availability`, mỗi phần tử có `day` và `shift`. Booking tham chiếu `studentId` và `tutorId`, lưu môn, cấp lớp, `schedule.day`, `schedule.shift` và `status`. Chỉ booking `accepted` chiếm lịch chính thức; backend kiểm tra trùng lịch của cả gia sư và học viên.

## Kiểm tra phân trang API

Khi backend chạy và database có đúng 24 gia sư seed, chạy từ thư mục gốc:

```sh
node server/scripts/check-pagination.js
```

Script gọi ba trang `page=1`, `2` và `3` với `limit=9`, tổng `24`, trang cuối `6` kết quả và không có ID trùng.

## Dữ liệu mẫu

Tài khoản demo khi không đặt biến mật khẩu seed: admin `admin@tutorcenter.vn` / `Admin123!`; học viên `student@tutorcenter.vn` / `Student123!`; các gia sư dùng mật khẩu `Tutor123!`. Tài khoản gia sư t11–t24 dùng email `tutor.t11@tutorcenter.vn` đến `tutor.t24@tutorcenter.vn`; email của t1–t10 được khai báo trong `server/seed.js`.

## Phân công

| Thành viên | Chức năng phụ trách | Nhánh |
| --- | --- | --- |
|  |  |  |
|  |  |  |
|  |  |  |
