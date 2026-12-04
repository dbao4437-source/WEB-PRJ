# Enrollment feature ownership map

This folder groups the enrollment and tuition work adapted from the seven files in `C:\Users\dbao4\test_app`. The original files remain in that project; this app uses a different enrollment schema and a shared Express server, so the original server, model, and controller are not copied in as a second backend.

## Frontend

| Original contribution | Current project location |
| --- | --- |
| `src/pages/Dashboard.jsx` (enrollment and revenue statistics) | `src/AdminDashboard.tsx` integrates `components/AdminPaymentStats.tsx` |
| `src/pages/MyEnrollments.jsx` | `src/StudentDashboard.tsx` integrates `components/StudentPayments.tsx`; payment handoff is in `pages/TuitionPayment.tsx` |
| `src/pages/Profile.jsx` | Current role-specific profile views: `src/StudentProfile.tsx` and the tutor profile section in `src/TutorDashboard.tsx`; `src/ProfileManagement.tsx` is a standalone prototype and is not imported by the current app |

## Backend

| Original contribution | Current project location |
| --- | --- |
| `server/server.js` | Shared entry point: `backend/server.js` |
| `server/routes/enrollmentRoutes.js` | Enrollment endpoints are mounted with the shared auth routes in `backend/routes/authRoutes.js` |
| `server/models/Enrollment.js` | Enrollment records are embedded in `backend/models/User.js` so student, tutor, and admin views use the same record |
| `server/controllers/enrollmentController.js` | Payment handlers: `backend/features/enrollments/controllers/paymentController.js`; registration, schedule, and shared account handlers remain in `backend/Controllers/authController.js` |

## Shared integration points

The feature folder owns the payment views and payment controller. The dashboards and route table import these modules, while the existing shared user model remains the source of truth. Keep the route URL and enrollment fields aligned when changing either side.

## Học phí qua QR trung tâm

<<<<<<< HEAD
Quản trị viên mở **Gia sư → Chỉnh học phí** để thiết lập đơn giá mỗi buổi. Số buổi của lượt đăng ký mới được tính từ lịch học và ngày kết thúc do học viên chọn.
=======
Quản trị viên mở **Gia sư → Chỉnh học phí** để thiết lập đơn giá và số buổi cho lượt đăng ký mới.
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10

1. Quản trị viên mở **Tài chính** và lưu ảnh QR của tài khoản trung tâm.
2. Học viên mở **Học phí**, quét QR, chuyển đúng số tiền và gửi xác nhận.
3. Quản trị viên đối chiếu giao dịch, xác nhận đã thu hoặc trả hồ sơ về bước thanh toán để học viên gửi lại.
4. Sau khi gia sư ghi nhận đủ số buổi đã dạy, quản trị viên chuyển lương và chọn **Hoàn thành trả lương** để lưu số tiền và mã giao dịch. Mỗi lớp thu qua QR được ghi trả lương một lần, tối đa bằng học phí đã thu.

Các giao dịch cũ đã trả trực tiếp cho gia sư giữ nguyên lịch sử và quyền vào lớp. Các khoản cũ đang chờ có nhãn riêng để quản trị viên đối chiếu. Doanh thu trung tâm chỉ cộng học phí qua QR đã được xác nhận.

## Chạy lại kiểm thử học phí và trả lương

Từ thư mục dự án, với MongoDB đang chạy ở `127.0.0.1:27017`:

```powershell
node --test backend/test/tuition.integration.test.js
```

Để kiểm thử cả giao diện trên Microsoft Edge:

```powershell
$env:TUTORCENTER_BROWSER_QA = '1'
node --test backend/test/tuition.integration.test.js
```

Bộ kiểm thử dùng cơ sở dữ liệu tạm và ảnh PNG minh họa. Trên môi trường chạy nền hạn chế, `TUTORCENTER_EDGE_LOCAL_ONLY=1` chạy Edge với hồ sơ tạm và chỉ dùng cho địa chỉ cục bộ của bộ kiểm thử.
