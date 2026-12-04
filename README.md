# TutorCenter — Đăng ký lớp, học phí và trả lương gia sư

Tài liệu mô tả luồng từ khi học viên chọn gia sư và xếp lịch đến khi trung tâm thu học phí, gia sư dạy đủ buổi và quản trị viên ghi nhận trả lương. Giao diện dùng React, TypeScript và Vite. API dùng Express và lưu dữ liệu bằng Mongoose trên MongoDB.

## Chức năng theo vai trò

| Vai trò | Thao tác |
| --- | --- |
| Học viên | Chọn gia sư và lịch học, gửi yêu cầu đăng ký, thanh toán qua QR trung tâm, xem lịch và tải tài liệu của lớp. |
| Gia sư | Nhận hoặc từ chối yêu cầu, xem lịch dạy, gửi tài liệu, ghi nhận và đánh giá buổi học đã hoàn thành. |
| Quản trị viên | Thiết lập đơn giá và số buổi, lưu QR trung tâm, đối soát học phí, ghi nhận trả lương và theo dõi số liệu trên dashboard. |

## Luồng xử lý

1. **Thiết lập khóa học.** Quản trị viên vào **Gia sư → Chỉnh học phí** để đặt đơn giá một buổi và số buổi cho lượt đăng ký mới. QR nhận học phí được lưu ở mục **Tài chính**.
2. **Đăng ký và xếp lịch.** Học viên chọn môn, ngày bắt đầu, hai ngày học khác nhau trong tuần và giờ bắt đầu. Hệ thống tính ngày kết thúc theo số buổi của khóa. Backend tính lại học phí theo cấu hình của gia sư, kiểm tra trùng thời gian với các lớp đang hoạt động của học viên hoặc gia sư rồi lưu yêu cầu ở trạng thái `pending`.
3. **Duyệt lớp.** Gia sư hoặc quản trị viên xử lý yêu cầu. Backend kiểm tra lịch một lần nữa trước khi chuyển lớp sang `active`. Học viên có thể mở trang thanh toán khi lớp đã được duyệt.
4. **Thu học phí.** Học viên quét QR của trung tâm trong mục **Học phí**, chuyển theo số tiền và nội dung hiển thị rồi gửi xác nhận. Hệ thống chuyển khoản thu sang `pending_confirmation`. Quản trị viên đối chiếu giao dịch ngân hàng và xác nhận đã thu, hoặc yêu cầu học viên gửi lại.
5. **Học và ghi nhận buổi dạy.** Khi học phí chuyển sang `paid`, lớp đang hoạt động được mở lịch và thông tin học. Gia sư gửi tài liệu và ghi nhận các buổi thực tế đã dạy. API kiểm tra ngày thuộc lịch lớp, từ chối ngày trong tương lai và chặn ghi nhận trùng ngày.
6. **Trả lương.** Khi lớp đã được trung tâm xác nhận học phí và gia sư đã dạy đủ số buổi, quản trị viên chuyển lương rồi chọn **Hoàn thành trả lương**. Hệ thống ghi một khoản lương trên mỗi lớp, kèm số tiền và mã giao dịch. Số tiền tối đa bằng học phí đã thu của lớp. Thu học phí và trả lương đều được đối soát thủ công.

Học phí khóa bằng **đơn giá một buổi × tổng số buổi**. Ví dụ, khóa 20 buổi với đơn giá 200.000 đ có học phí 4.000.000 đ. Đơn giá và số buổi được lưu trên bản ghi đăng ký để các màn hình cùng dùng số liệu đã chốt.

## Dữ liệu MongoDB và thống kê

| Nơi lưu | Dữ liệu |
| --- | --- |
| `users.enrollments` | Đăng ký của học viên, khóa `tutorId`, lịch, đơn giá, số buổi, học phí, trạng thái lớp và trạng thái thanh toán. |
| `users.enrollments[].sessions` | Ngày học, thời điểm gia sư hoàn thành và kết quả đánh giá từng buổi. |
| `users.enrollments[].tutorPayout` | Số tiền trả lương, mã giao dịch, thời điểm ghi nhận và tài khoản quản trị viên thực hiện. |
| `tutor` | Hồ sơ gia sư được tham chiếu từ `tutorId`, gồm cấu hình học phí và số buổi. |
| `tuitionsettings` | Ảnh QR nhận học phí của trung tâm, lưu dưới mã `center-tuition`. |

`status` mô tả tình trạng lớp (`pending`, `active`, `rejected`). `paymentStatus` mô tả tình trạng học phí (`unpaid`, `pending_confirmation`, `paid`). Nếu admin yêu cầu gửi lại, học phí quay về `unpaid` để học viên gửi xác nhận mới.

Dashboard admin tính **tổng học phí đã thu** từ các lớp có `paymentRecipient: 'center'` và `paymentStatus: 'paid'`, bỏ qua giao dịch có `paymentMode: 'test'`. **Tổng lương đã trả** lấy từ `tutorPayout.amount` của các lớp đó. **Học phí còn lại** bằng tổng học phí đã thu trừ tổng lương đã trả. Các khoản cũ trả trực tiếp cho gia sư vẫn có lịch sử riêng.

## Cây thư mục

```text
WEB_GiaSu/
├── src/
│   ├── App.tsx
│   ├── StudentDashboard.tsx
│   ├── TutorDashboard.tsx
│   ├── AdminDashboard.tsx
│   ├── AdminManagementPanels.tsx
│   └── features/enrollments/
│       ├── components/
│       │   ├── StudentPayments.tsx
│       │   ├── AdminTuitionPanel.tsx
│       │   └── AdminPaymentStats.tsx
│       ├── pages/TuitionPayment.tsx
│       └── enrollments.css
└── backend/
    ├── server.js
    ├── Controllers/authController.js
    ├── routes/authRoutes.js
    ├── models/
    │   ├── User.js
    │   └── Tutor.js
    ├── features/enrollments/
    │   ├── controllers/
    │   │   ├── paymentController.js
    │   │   └── classMaterialController.js
    │   ├── models/TuitionSettings.js
    │   └── services/scheduleConflictService.js
    └── test/tuition.integration.test.js
```

| Mã nguồn | Đọc phần nào |
| --- | --- |
| [StudentDashboard.tsx](src/StudentDashboard.tsx) | Form xếp lịch, `saveEnrollment`, danh sách lớp và lịch học. |
| [TutorDashboard.tsx](src/TutorDashboard.tsx) | Nhận lớp, quản lý lịch dạy, ghi nhận buổi học và gửi tài liệu. |
| [StudentPayments.tsx](src/features/enrollments/components/StudentPayments.tsx) · [TuitionPayment.tsx](src/features/enrollments/pages/TuitionPayment.tsx) | Danh sách học phí, QR và gửi xác nhận chuyển khoản. |
| [AdminTuitionPanel.tsx](src/features/enrollments/components/AdminTuitionPanel.tsx) · [AdminPaymentStats.tsx](src/features/enrollments/components/AdminPaymentStats.tsx) | Cấu hình QR, đối soát, trả lương và hiển thị thống kê. |
| [authController.js](backend/Controllers/authController.js) · [scheduleConflictService.js](backend/features/enrollments/services/scheduleConflictService.js) | `enrollStudent`, duyệt lớp, kiểm tra trùng lịch, `completeTutorLesson` và `getAdminDashboard`. |
| [paymentController.js](backend/features/enrollments/controllers/paymentController.js) | `payEnrollmentTuition`, `reviewTuitionTransfer` và `recordTutorPayout`. |

## API chính

Các đường dẫn dưới đây bắt đầu từ `/api/auth`. Các API trong bảng dùng token đăng nhập. Các route `/admin/...` kiểm tra thêm quyền quản trị viên.

| Phương thức | Đường dẫn | Tác vụ |
| --- | --- | --- |
| `POST` | `/enrollments` | Đăng ký và xếp lịch học. |
| `PUT` | `/tutor/students/:studentId/enrollments/:enrollmentId` | Gia sư duyệt hoặc từ chối yêu cầu. |
| `PUT` | `/admin/students/:studentId/enrollments/:enrollmentId/status` | Admin duyệt hoặc từ chối yêu cầu. |
| `PUT` | `/admin/tutors/:id/course-settings` | Lưu đơn giá một buổi và số buổi của khóa. |
| `GET` | `/enrollments/:enrollmentId/payment-instructions` | Lấy thông tin học phí và QR. |
| `PUT` | `/enrollments/:enrollmentId/pay` | Gửi xác nhận đã chuyển khoản. |
| `PUT` | `/admin/tuition/qr` | Lưu QR nhận học phí. |
| `PUT` | `/admin/students/:studentId/enrollments/:enrollmentId/payment/review` | Xác nhận đã thu hoặc yêu cầu gửi lại. |
| `PUT` | `/tutor/students/:studentId/enrollments/:enrollmentId/sessions/:lessonDate/complete` | Ghi nhận và đánh giá buổi dạy. |
| `PUT` | `/admin/students/:studentId/enrollments/:enrollmentId/payout` | Ghi nhận khoản trả lương. |
| `GET` | `/admin/dashboard` | Lấy danh sách lớp và số liệu thống kê. |

Xem định nghĩa route trong [authRoutes.js](backend/routes/authRoutes.js).

## Chạy trên máy local

Cần Node.js 22.12 trở lên hoặc Node.js 20 từ phiên bản 20.19, cùng với npm và một MongoDB đang chạy. Các lệnh dưới đây dùng PowerShell và bắt đầu tại thư mục gốc của repo.

**Terminal 1 — Backend**

```powershell
cd backend
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Mở `backend/.env`, đặt `MONGO_URI` theo MongoDB của bạn và thay giá trị mẫu `JWT_SECRET` bằng chuỗi ngẫu nhiên. Mặc định backend dùng `mongodb://127.0.0.1:27017/tutor_center` và cổng `5000`. Các màn hình trong tài liệu gọi API qua `http://localhost:5000`.

```powershell
npm run dev
```

**Terminal 2 — Frontend**

```powershell
npm ci
npm run dev
```

Mở địa chỉ Vite in trong terminal, thường là `http://localhost:5173`. Sử dụng tài khoản học viên, gia sư và quản trị viên trong dữ liệu của môi trường đang chạy để thực hiện luồng trên.

## Kiểm thử học phí và trả lương

Chạy từ thư mục gốc sau khi cài thư viện và khởi động MongoDB cục bộ tại `127.0.0.1:27017`.

```powershell
node --test backend/test/tuition.integration.test.js
```

Bộ kiểm thử tạo cơ sở dữ liệu tạm. Các ca chính kiểm tra quyền theo vai trò, học phí theo khóa, QR, báo chuyển khoản trùng, đối soát, mở quyền vào lớp và ghi nhận lương đúng điều kiện. Để chạy thêm kịch bản giao diện trên Microsoft Edge, đặt biến môi trường trước khi chạy lại.

```powershell
$env:TUTORCENTER_BROWSER_QA = '1'
node --test backend/test/tuition.integration.test.js
```
