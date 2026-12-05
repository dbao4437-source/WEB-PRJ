# Nhật ký sửa lỗi — Nhánh `fix/darkmode-and-route`

Nhánh làm việc: `fix/darkmode-and-route` (tách từ commit `127e9a6`, **chưa push** và **chưa gộp vào `main`**).
Cơ chế dark mode của dự án: gắn `data-theme="dark"` (và class `dark`) lên thẻ `<html>` qua `ThemeContext.tsx`, toàn bộ rule dark mode viết dưới selector `html[data-theme="dark"]` trong `src/styles/dark-mode.css`, sử dụng bộ CSS variables sẵn có (`--bg-page: #0b1220`, `--bg-card: #111c30`, `--bg-elevated: #172540`, `--bg-input: #0f172a`, `--bg-input-disabled: #162238`, `--border: #223452`, `--border-strong: #2d4368`, `--text-primary: #f1f5f9`, `--text-secondary: #cbd5e1`, `--text-muted: #94a3b8`, `--placeholder: #8499b5`, `--accent: #38bdf8`, `--accent-gold: #fbbf24`).

---

## Commit 1 — `fix(dark-mode): fix contrast on tutor profile detail page`
- **File sửa**: `src/styles/dark-mode.css`
- **Nguyên nhân & thay đổi**:
  - `.tutor-profile-page .profile-identity` trước đó chưa có override nền tối (giữ `#fff` trong `TutorProfile.css`) trong khi `h1` đổi sang `--text-primary` → tên gia sư bị tàng hình. Đã thêm nền `var(--bg-card)` và viền `var(--border)`.
  - `.tutor-profile-page .profile-info-item strong` trước đó giữ chữ nâu `#3d2b0f` trên nền tối → đổi sang `var(--text-primary)`; `.profile-info-item` đặt `background: transparent` với đường kẻ đáy `var(--border)`, nhãn `span` dùng `var(--text-muted)`.
  - Rà soát `TutorProfile.css` và bổ sung tương phản cho các thành phần hard-code màu sáng/nâu khác trên trang `/tutors/:id`: `.profile-cover span`, `.profile-avatar` (viền ảnh), `.profile-avatar-fallback`, `.profile-identity-text p` / `i` / `strong`, `.profile-rating-summary`, `.profile-rating-score`, `.profile-rating-stars`, `.profile-rating-meta > span`, `.profile-review-head span` / `i`, `.profile-reviews article p`, `.tc-notice.error`.
- **Kiểm tra sau commit**: `npm run lint` (0 lỗi), `npm run build` (thành công), `node --test backend/test/tutorService.unit.test.js` (7/7 pass).

---

## Commit 2 — `fix(dark-mode): style money input, school picker, schedule cells, and confirm modal`
- **File sửa**: `src/styles/dark-mode.css`
- **Nguyên nhân & thay đổi**:
  - `.tutor-profile-theme-blue .money-input-wrap` (ô Học phí) trước đó giữ nền `#fbfcfe` (và `#f4f6f9` khi disabled) trong khi input bên trong có `background: transparent !important` và chữ `--text-primary` → chữ trắng trên nền trắng. Đã thêm nền `var(--bg-input)` (hoặc `var(--bg-input-disabled)`), viền `var(--border-strong)`, chữ `> span` dùng `var(--text-secondary)`, placeholder dùng `var(--placeholder)`.
  - `.tutor-profile-theme-blue .school-options` và các nút bên trong (`.school-options button`, `.school-other`, `.school-no-results`, `.school-custom-reset`): chuyển sang `--bg-card`, `--bg-elevated` khi hover/chọn, chữ `--text-primary` / `--accent`.
  - Lưới lịch rảnh `.tutor-availability-theme-blue`: thêm nền tối cho `thead`, `.schedule-cell` (mặc định `--bg-input` chữ `--text-muted`, hover `--bg-elevated` viền `--accent`, `.selected` xanh ngọc trong suốt `rgba(52, 211, 153, 0.18)` viền `#34d399` chữ `#6ee7b7`, `.booked` đậm hơn `rgba(16, 185, 129, 0.28)` viền `#10b981` chữ `#a7f3d0`), và `.tutor-availability-legend` (`.legend-free`, `.legend-booked`, `.legend-empty`).
  - Popup xác nhận `.role-modal-backdrop` và `.role-modal.confirm-modal` (tiêu đề `h2`, đoạn văn `> p`): chuyển sang `--bg-card`, viền `--border-strong`, chữ `--text-primary` / `--text-secondary`.
- **Kiểm tra sau commit**: `npm run lint` (0 lỗi), `npm run build` (thành công), `node --test backend/test/tutorService.unit.test.js` (7/7 pass).

---

## Commit 3 — `fix(dark-mode): fix overview meta pill, results subtitle, and tutor schedule panel`
- **File sửa**: `src/styles/dark-mode.css`
- **Thay đổi**:
  1. `.overview-faculty-meta`: tách khỏi nhóm `color: var(--text-muted)` (vốn làm chữ xám mờ trên nền vàng nhạt `#fef9c3`), chuyển sang pill vàng trong suốt `background: rgba(251, 191, 36, 0.15); border: 1px solid rgba(251, 191, 36, 0.3); color: #fde68a;`.
  2. `.tutor-list-page .tc-results-head > span`: thêm vào nhóm `color: var(--text-secondary)` để dòng số/phụ đề không bị chữ nâu `#713F12` chìm trên nền tối.
  3. Sửa lỗi gõ nhầm `.tutor-schedule-card` (đã kiểm tra toàn repo không tồn tại class này) thành `.tutor-schedule-page .tutor-schedule-panel`, đồng thời bổ sung đầy đủ dark mode cho trang `/tutor/schedule` (`.tutor-schedule-page`, `.tutor-schedule-head h2`, `.tutor-schedule-back`, `.schedule-grid thead`, `.schedule-cell` thường/hover/selected/booked, `.tutor-availability-legend`, `.tutor-schedule-error`, `.tutor-schedule-success`).
- **Kiểm tra sau commit**: `npm run lint` (0 lỗi), `npm run build` (thành công), `node --test backend/test/tutorService.unit.test.js` (7/7 pass).

---

## Commit 4 — `fix(backend): protect POST /api/tutors for admin and remove dead routes`
- **File sửa**: `backend/routes/tutorRoutes.js`
- **Kiểm tra an toàn trước khi sửa**:
  - Đã grep `/api/tutors` và `createTutor` trên toàn `src/` và `backend/`: frontend (`src/api/tutorApi.js`, `StudentDashboard.tsx`) chỉ gọi `GET /tutors`, `GET /tutors/:id`, `GET/PUT /tutors/me`, `PUT /tutors/:id/availability`, và `POST /tutors/upload/avatar`; không có component hoặc script nào gọi `POST /api/tutors`.
- **Thay đổi**:
  - Đổi `router.post('/', createTutor)` thành `router.post('/', authMiddleware, authorize('admin'), createTutor)` (khớp với `authMiddleware` + `authorize(...)` ở các route khác trong `tutorRoutes.js`).
  - Xóa 2 route chết bị che khuất hoàn toàn phía sau (`router.get('/', getTutors)` và `router.get('/:id', getTutorById)`, vì dòng 17 đã có `router.get('/', listTutors)` và dòng 25 đã có `router.get('/:id', getTutor)`) và bỏ import thừa `getTutors`, `getTutorById` ở dòng 2. Giữ nguyên thứ tự mọi route còn lại (`/me` vẫn đứng trước `/:id`).
- **Kiểm tra sau commit**:
  - `node --check backend/routes/tutorRoutes.js`: hợp lệ.
  - `npm run lint`: 0 lỗi.
  - `npm run build`: thành công.
  - `node --test backend/test/tutorService.unit.test.js`: 7/7 pass.
  - Kiểm tra HTTP trực tiếp trên Express router với model mock: `POST /api/tutors` không token → `401`, token `student` → `403`, `GET /api/tutors` không token → `200`, `GET /api/tutors/:id` không token → `200`.

---

## Những gì KHÔNG sửa và lý do
- `src/login.tsx`, `src/register.tsx`, `src/api/client.js`, `vite.config.ts`, `vercel.json`, các file Dashboard (`StudentDashboard.tsx`, `TutorDashboard.tsx`, `AdminDashboard.tsx`), file cấu hình deploy và `.env`: nằm ngoài phạm vi và thuộc danh sách cấm sửa để tránh ảnh hưởng bản deploy đang chạy.
- Giao diện Light Mode ở `TutorProfile.css`, `TutorProfileTab.css`, `TutorSchedule.css`, `TutorList.css`, `StudentDashboard.css`: giữ nguyên 100%, mọi thay đổi dark mode được cô lập dưới `html[data-theme="dark"]`.
- File `backend/Controllers/tutorController.js` (`exports.getTutors`, `exports.getTutorById`): vẫn giữ nguyên vì `backend/routes/authRoutes.js` dòng 66–67 đang sử dụng `GET /api/auth/tutors` và `GET /api/auth/tutors/:id`.
- `study/cau-hay-sai.md`: không tạo và không ghi vào theo đúng yêu cầu.

---

## Hướng dẫn kiểm tra bằng tay (Light Mode & Dark Mode)
Với từng trang bên dưới, bật công tắc Dark Mode ở góc trên bên phải rồi chuyển lại Light Mode để đối chiếu:
1. **Trang chủ (`/` — mục Tổng quan)**:
   - Kiểm tra carousel *Đội ngũ gia sư*: badge đánh giá/kinh nghiệm `.overview-faculty-meta` (ví dụ `★ 4.9 · 5 năm kinh nghiệm`) rõ chữ trên nền tối, không bị chói vàng hay xám mờ.
2. **Trang Tìm gia sư (`/tutors`)**:
   - Kiểm tra tiêu đề *Danh sách gia sư* và dòng mô tả bên phải (`.tc-results-head > span`) đọc rõ ràng trên nền tối.
3. **Trang Chi tiết gia sư (`/tutors/:id`)**:
   - Kiểm tra phần đầu thẻ hồ sơ (`.profile-identity`): nền tối đồng bộ với khung dưới, tên gia sư (`h1`), phụ đề, nút *Đặt lịch* và khung điểm đánh giá đều rõ ràng.
   - Kiểm tra cột *Thông tin cá nhân* (`.profile-info-item strong`): tên trường, chuyên ngành, khu vực, hình thức dạy hiển thị chữ sáng rõ trên nền tối.
4. **Trang Hồ sơ gia sư (`/?tab=profile` với tài khoản gia sư)**:
   - Kiểm tra ô *Học phí/giờ* (`.money-input-wrap`): nền tối, chữ và đơn vị `đ / giờ` màu sáng, placeholder dễ đọc.
   - Kiểm tra ô chọn trường (`.school-options`): mở danh sách gợi ý, di chuột và chọn một trường để kiểm tra nền tối & hover/active.
   - Kiểm tra lưới lịch rảnh (`.schedule-grid`): bấm bật/tắt các ô `.schedule-cell`, kiểm tra phân biệt rõ giữa ô trống, ô rảnh đang chọn (`selected`), và ô đã có lịch (`booked`).
   - Thay đổi thử 1 ô rồi bấm sang tab khác để kiểm tra popup xác nhận (`.confirm-modal`).
5. **Trang Lịch rảnh (`/tutor/schedule` với tài khoản gia sư)**:
   - Mở trực tiếp đường dẫn `/tutor/schedule`, kiểm tra khung `.tutor-schedule-panel` có nền tối chuẩn `--bg-card`, lưới ô chọn và các badge chú thích đều đọc rõ.
6. **Kiểm tra API `POST /api/tutors` (nếu chạy backend local)**:
   - Gửi `POST http://localhost:5000/api/tutors` không kèm header `Authorization` → nhận `401`.
   - Gửi với token tài khoản học viên/gia sư → nhận `403`.
   - Mở `GET http://localhost:5000/api/tutors` và `GET http://localhost:5000/api/tutors/<id>` không token → vẫn trả `200`.
