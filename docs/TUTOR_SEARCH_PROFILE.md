# Tài liệu kỹ thuật: Tìm kiếm gia sư & Hồ sơ gia sư

Tài liệu mô tả kiến trúc, API, schema dữ liệu, luồng hoạt động và checklist kiểm thử cho 2 chức năng được ghép từ `WEB-PRJ` vào `Web_GiaSu` trên nhánh `feature/tutor-search-profile`.

---

## 1. Phạm vi chức năng

### A. Tìm kiếm gia sư (`/tutors`, `/tutors/:id`, `/?tab=tutors`)
- **Thanh tìm kiếm từ khóa**: hỗ trợ autocomplete theo tên gia sư & môn học (`TutorSearchAutocomplete`), phím tắt `Ctrl K` / `⌘ K`, debounce `400ms`.
- **Bộ lọc cơ bản & nâng cao**:
  - Cơ bản: Môn học (`subject`), Cấp lớp (`level`/`grade`), Khu vực (`area`).
  - Nâng cao: Hình thức dạy (`Online` / `Offline` / `Cả hai`), Ngày dạy (`day`), Ca dạy (`shift`: `Sáng` / `Chiều` / `Tối`), Sắp xếp (`fee-asc`, `fee-desc`, `rating-desc`, `rating-asc`, `experience-desc`), nút **Đặt lại bộ lọc**.
- **Đồng bộ URL query string**: toàn bộ bộ lọc, kiểu sắp xếp và số trang hiện tại (`page`) được đồng bộ hai chiều với URL (`?q=...&subject=...&page=...`, giữ nguyên `?tab=tutors` khi mở trong `StudentDashboard`).
- **Danh sách & Phân trang**: lưới responsive 3 cột (`1280px`) → 2 cột (`<= 1024px`, gồm `768px`) → 1 cột (`<= 640px`, gồm `375px`, bộ lọc gập mở được), phân trang **9 gia sư/trang** qua Zustand (`src/store/tutorStore.ts`).
- **Trang chi tiết (`/tutors/:id`)**: banner, thông tin cá nhân, học phí/giờ, hình thức, kinh nghiệm, học vấn, chuyên ngành, chứng chỉ, thành tích nổi bật, lịch rảnh trong tuần, tổng quan hoạt động, đánh giá từ học viên, và nút **Đăng ký học** (khi học viên đã đăng nhập sẽ mở modal đăng ký lớp hiện có của `Web_GiaSu`).
- **Trạng thái giao diện**: đủ loading skeleton/status, trạng thái rỗng (`"Không tìm thấy gia sư phù hợp"` + nút đặt lại), trạng thái lỗi (`role="alert"` + nút `"Thử lại"`), và 404.

### B. Hồ sơ gia sư & Lịch rảnh (`/?tab=profile`, `/?tab=schedule`, `/tutor/account` → redirect `/?tab=profile`, `/tutor/schedule`)
- **Tổng quan & thanh % hoàn thiện**: banner `"HỒ SƠ GIA SƯ"`, thanh tiến độ % hoàn thiện tính theo 16 mục thông tin, cảnh báo liệt kê rõ các mục còn thiếu.
- **Ảnh đại diện (`ImageUploader`)**: chọn ảnh JPG/PNG/WEBP tối đa `2MB`, upload multipart lên `/api/tutors/upload/avatar`, nút xóa ảnh. Khi lưu thành công, backend xóa ảnh cũ trong `backend/uploads/` nếu hợp lệ và không còn hồ sơ khác dùng.
- **Trường thông tin**:
  - Đọc-only: email đăng nhập (`loginEmail`), học phí mỗi giờ (`MoneyInput` disabled). Gia sư **không** tự đổi mật khẩu tại trang này.
  - Tự chỉnh sửa: họ tên, giới tính, năm sinh, chức danh, số điện thoại VN (`03/05/07/08/9...` hoặc `+84...`), email liên hệ, khu vực sinh sống, tỉnh/thành phố, khu vực dạy (`MultiChipSelect`), môn dạy 1–5 môn (`MultiChipSelect`), cấp lớp (`MultiChipSelect`), hình thức dạy, số năm kinh nghiệm, học vấn (`SearchableSelect` hỗ trợ tìm kiếm, điều hướng bàn phím, tự đóng khi click ra ngoài, hoặc tự nhập trường ngoài danh sách), chuyên ngành, chứng chỉ (`MultiChipSelect` hỗ trợ thêm tùy chỉnh), giới thiệu.
- **Cảnh báo rời trang chưa lưu**: nút Lưu chỉ bật khi `dirty === true`; cảnh báo qua `beforeunload` khi đóng/reload tab và `ConfirmDialog` khi chuyển tab trong `TutorDashboard`.
- **Lịch rảnh trong tuần (`AvailabilityGrid`)**: lưới `7 ngày × 3 ca (Sáng/Chiều/Tối)` phân biệt ca trống (`—` = rảnh), ca gia sư tự đánh dấu bận (`Có lịch`), và ca đã có học viên đăng ký (`Có lịch`, khóa không cho bỏ).

---

## 2. Danh sách API

Base URL frontend gọi qua Vite proxy `/api` (mặc định chuyển về `https://web-prj-2eg8.onrender.com/api`).

| Method | Đường dẫn | Quyền truy cập | Tham số / Body | Mã trả về |
|---|---|---|---|---|
| `GET` | `/api/tutors` | Công khai | Query: `keyword`/`q`, `subject`, `grade`/`level`, `area`, `format`/`mode`, `day`, `shift`, `minFee`, `maxFee`, `sort`, `page` (mặc định `1`), `limit` (mặc định `10`, tối đa `50`) | `200` `{ data, total, page, limit, totalPages }`, `500` |
| `GET` | `/api/tutors/:id` | Công khai | Param `id` (ObjectId hợp lệ) | `200` DTO gia sư (ẩn `phone`, `contactEmail`), `404` nếu không tồn tại hoặc `id` sai |
| `GET` | `/api/tutors/me` | `tutor` (Bearer JWT) | — | `200` hồ sơ gộp `Tutor` + `User` (kèm `phone`, `contactEmail`, `loginEmail`), `401`, `403`, `404` |
| `PUT` | `/api/tutors/me` | `tutor` (Bearer JWT) | Body JSON các trường hồ sơ được phép; **tự động bỏ qua** `hourlyRate`, `price`, `pricePerSession`, `pricePer25Min`, `sessionsPerCourse` | `200` hồ sơ sau cập nhật, `400` dữ liệu/avatar sai, `401`, `403`, `404`, `409` trùng SĐT/email liên hệ |
| `PUT` | `/api/tutors/:id` | `tutor` (chỉ chính chủ) | Tương tự `PUT /api/tutors/me` (chặn nếu `admin` hoặc không khớp chủ sở hữu) | `200`, `400`, `401`, `403`, `404`, `409` |
| `PUT` | `/api/tutors/:id/availability` | `tutor` (chính chủ) hoặc `admin` | Body: `{ busySlots: [{ day, shift }] }` hoặc `{ availability: [...] }` | `200` `{ ..., busySlots, bookedSlots, availability }`, `400`, `401`, `403`, `404` |
| `POST` | `/api/tutors/upload/avatar` | `tutor` hoặc `admin` | `multipart/form-data` field `image` (JPG/PNG/WEBP ≤ 2MB) | `201` `{ path: "/uploads/<uuid>.<ext>" }`, `400` file sai định dạng/quá 2MB/thiếu file, `401`, `403` |
| `GET` | `/uploads/<filename>` | Công khai (tĩnh) | Chặn riêng `/uploads/class-materials` trả `404` | `200` file ảnh, `404` |

> **Lưu ý route cũ của `Web_GiaSu`**: `POST /api/tutors` (`createTutor`) và `/api/auth/tutors` vẫn được giữ nguyên để không làm gián đoạn luồng cũ của nhóm.

---

## 3. Cấu trúc Collection `tutor` (`backend/models/Tutor.js`)

Collection name: `tutor` (`strict: false`, `timestamps: true`, `versionKey: false`).

- **Trường cũ của `Web_GiaSu` được giữ nguyên**: `userId`, `name`, `fullName`, `bio`, `subjects`, `subjectsTaught`, `title`, `achievements`, `avatar`, `rating`, `reviewCount`, `price`, `pricePerSession`, `sessionsPerCourse`, `pricePer25Min`, `teachingForm`, `'teaching form'`.
- **Trường mở rộng từ `WEB-PRJ`**:
  - `email`: string (lowercase)
  - `grades`: `[String]`
  - `areas`: `[String]`
  - `teachingFormat`: `'Online' | 'Offline' | 'Cả hai'` (default `'Cả hai'`)
  - `hourlyRate`: `Number` (default `0`, min `0`)
  - `experienceYears`: `Number` (default `0`, min `0`)
  - `education`: `String`
  - `major`: `String`
  - `certificates`: `[String]`
  - `phone`: `String`
  - `contactEmail`: `String`
  - `availability`: `[{ day, shift }]`
  - `busySlots`: `[{ day, shift }]`
  - `teachingStyle`: `String`
  - `stats`: `{ studentsCount, lessonsCount, responseTime }`
  - `reviews`: `[{ studentName, rating, comment, date }]`

### Đối chiếu các trường đồng bộ sang `User` (`backend/models/User.js`)
Trong `updateMyTutor`, các trường ghi vào `User` gồm: `fullName`, `phone`, `gender`, `birthYear`, `title`, `bio`, `region`, `city`, `avatar`, `subjectsTaught`, `institution`, `major`, `tutorProfileId`. Toàn bộ các trường này **đều đã tồn tại** trong `backend/models/User.js`.

---

## 4. Luồng dữ liệu

```text
React UI (TutorList / TutorProfile / TutorProfileTab / AvailabilityGrid)
  │
  ├──► Zustand Store (src/store/tutorStore.ts: page, limit=9, total, totalPages)
  │
  ├──► API Client (src/api/tutorApi.js → src/api/client.js: gắn Bearer JWT, FormData, bắt 401)
  │
  ▼ (Vite proxy /api & /uploads → https://web-prj-2eg8.onrender.com)
Express App (backend/server.js)
  ├── /uploads/class-materials ─► 404 (chặn truy cập trực tiếp tài liệu lớp)
  ├── /uploads ─► express.static(backend/uploads)
  └── /api/tutors (backend/routes/tutorRoutes.js)
        ├── authMiddleware (JWT) + authorize(...roles) + uploadImage (Multer 2MB)
        ├── tutorController.js (validate input/avatar, chặn sửa học phí, xóa ảnh cũ an toàn)
        ├── tutorService.js (escape regex, filter, sort ổn định + _id, pagination, DTO)
        └── Mongoose Models (Tutor, User) ──► MongoDB (collection `tutor`, `users`)
```

---

## 5. Cách chạy thử cục bộ

1. **Cài package** (tại root `Web_GiaSu` và thư mục `backend/`):
   ```bash
   npm install
   cd backend && npm install
   ```
2. **Tạo file môi trường**: sao chép `backend/.env.example` thành `backend/.env` và điền `PORT=5000`, `MONGO_URI=...`, `JWT_SECRET=...`.
3. **Dữ liệu mẫu**: KHÔNG chạy script seed lên database thật nếu chưa có dữ liệu test riêng. Có thể tạo 1 tài khoản `tutor` bằng màn hình Đăng ký (`/register`), sau đó đăng nhập và cập nhật hồ sơ tại `/?tab=profile` (backend tự khởi tạo document `Tutor` liên kết nếu chưa có).
4. **Khởi động**:
   - Backend: `cd backend && npm run dev`
   - Frontend: `npm run dev`
5. **Chạy unit test `tutorService` (không cần MongoDB)**:
   ```bash
   node --test backend/test/tutorService.unit.test.js
   ```

---

## 6. Checklist kiểm thử thủ công (QA)

### A. Tìm kiếm & Danh sách gia sư (`/tutors`, `/?tab=tutors`)
- [ ] Nhấn `Ctrl K` (hoặc `⌘ K` trên Mac) focus vào ô tìm kiếm, gõ ký tự đặc biệt (vd `C++`, `Toán (12)`) không lỗi 500.
- [ ] Autocomplete hiển thị tối đa 4 gợi ý, điều hướng bằng `↑`/`↓`/`Enter`/`Esc`, click ngoài tự đóng.
- [ ] Debounce `400ms` khi gõ; chọn Môn học, Cấp lớp, Khu vực, mở "Bộ lọc nâng cao" (Hình thức, Ngày dạy, Ca dạy, Sắp xếp) → URL query string cập nhật đúng.
- [ ] Reload lại trang với URL có `?q=...&subject=...&page=2` → giao diện khôi phục đúng bộ lọc và trang 2.
- [ ] Bấm **Đặt lại bộ lọc** → xóa bộ lọc, quay về trang 1.
- [ ] Lưới card hiển thị 3 cột ở `1280px`, 2 cột ở `768px`, 1 cột ở `375px` (nút "Bộ lọc" gập/mở được trên mobile).
- [ ] Thử tìm chuỗi không có kết quả → hiện `"Không tìm thấy gia sư phù hợp"` + nút `"Đặt lại bộ lọc"`.
- [ ] Ngắt backend → hiện thông báo lỗi + nút `"Thử lại"`.

### B. Chi tiết gia sư (`/tutors/:id`)
- [ ] Bấm `"Xem hồ sơ"` trên thẻ gia sư → mở trang chi tiết hiển thị banner, thông tin cá nhân, học phí/giờ, giới thiệu, thành tích, lịch rảnh, thống kê, đánh giá.
- [ ] Thử nhập ID không tồn tại hoặc ID sai định dạng → hiện `"Không tìm thấy gia sư"` + link quay lại.
- [ ] Học viên bấm `"Đăng ký học"` → mở modal đặt lịch của `StudentDashboard`.

### C. Hồ sơ gia sư & Lịch rảnh (`/?tab=profile`, `/tutor/account`, `/?tab=schedule`, `/tutor/schedule`)
- [ ] Truy cập `/tutor/account` khi đăng nhập role `tutor` → tự chuyển hướng về `/?tab=profile`.
- [ ] Kiểm tra thanh `%` hoàn thiện và cảnh báo mục còn thiếu cập nhật theo dữ liệu nhập.
- [ ] Trường email đăng nhập & học phí mỗi giờ bị khóa (`disabled`), không có form tự đổi mật khẩu.
- [ ] Sửa SĐT sai định dạng, email liên hệ sai, năm sinh < 1940 hoặc > hiện tại - 16, kinh nghiệm < 0 → báo lỗi đỏ ngay dưới từng ô.
- [ ] Nút **Lưu hồ sơ gia sư** bị vô hiệu hóa khi chưa có thay đổi; bật lại khi có sửa đổi.
- [ ] Khi có thay đổi chưa lưu: chuyển tab hiện `ConfirmDialog`, đóng/reload tab hiện hộp thoại `beforeunload`.
- [ ] Upload ảnh > 2MB hoặc sai định dạng (`.txt`, `.gif`) → báo lỗi rõ; upload JPG/PNG/WEBP ≤ 2MB → thành công, khi đổi ảnh mới & lưu DB xong, file ảnh cũ trong `backend/uploads/` bị xóa an toàn.
- [ ] Gửi request `PUT /api/tutors/me` kèm `hourlyRate: 9999999` → server trả `200` nhưng học phí trong DB không thay đổi.
- [ ] Lịch rảnh (`/?tab=schedule` & `/tutor/schedule`): bật/tắt ca bận, ca đã có lớp học viên không cho bỏ chọn, lưu xong reload vẫn giữ đúng.

### D. Ma trận phân quyền (kiểm tra API bị chặn đúng mã)
- [ ] **Khách (chưa đăng nhập)**: `GET /api/tutors`, `GET /api/tutors/:id` → `200`; gọi `GET /api/tutors/me`, `PUT /api/tutors/me`, `POST /api/tutors/upload/avatar`, `PUT /api/tutors/:id/availability` → `401`.
- [ ] **Học viên (`student`)**: vào `/tutor/account` hoặc `/tutor/schedule` → hiện màn hình `403`; gọi `GET/PUT /api/tutors/me`, `POST /api/tutors/upload/avatar`, `PUT /api/tutors/:id/availability` → `403`.
- [ ] **Gia sư (`tutor`)**: `PUT /api/tutors/<id_gia_sư_khác>` hoặc `PUT /api/tutors/<id_gia_sư_khác>/availability` → `403`.
- [ ] **Admin (`admin`)**: gọi `GET/PUT /api/tutors/me` hoặc `PUT /api/tutors/:id` → `403` / `400` (không tự sửa qua luồng gia sư); truy cập `/uploads/class-materials/...` trực tiếp → `404`.
