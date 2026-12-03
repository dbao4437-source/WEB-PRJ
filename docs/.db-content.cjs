module.exports = ({ h1, h2, p, bullet, code, table, source }) => {
  h1('20. Cơ sở dữ liệu MongoDB của TutorCenter');
  p('Dự án kết nối vào cơ sở dữ liệu tutor_center. MongoDB lưu dữ liệu theo collection, mỗi collection gồm các tài liệu có cấu trúc giống JSON. Trong tài liệu, một số thông tin là mảng hoặc đối tượng lồng nhau. Mongoose khai báo các trường, kiểu dữ liệu, giá trị mặc định và chỉ mục mà mã phía máy chủ sử dụng.');
  h2('Các collection đã thấy trong MongoDB cục bộ');
  table(['Collection', 'Dữ liệu và vai trò'], [
    ['users', 'Tài khoản học viên, gia sư và admin. Tài khoản học viên chứa enrollments cùng trạng thái lớp, học phí, các buổi học và hồ sơ lương.'],
    ['tutor', 'Hồ sơ giảng dạy. Chứa môn, đơn giá mỗi buổi, số buổi trong khóa và userId liên kết tài khoản gia sư.'],
    ['tuitionsettings', 'Cấu hình QR nhận học phí của trung tâm. Khóa bản ghi được dùng là chuỗi center-tuition, khác với ID ObjectId của tài khoản và lớp.'],
    ['notifications', 'Nội dung thông báo và người nhận. Ví dụ thông báo trung tâm đã xác nhận học phí cho một lớp.'],
    ['admin_audit_logs', 'Nhật ký một số thao tác quản trị như chỉnh cấu hình khóa, duyệt lớp hoặc thay link phòng học.'],
    ['overview, pushsubscriptions', 'Nội dung trang tổng quan và đăng ký thông báo trên trình duyệt. Hai collection này hỗ trợ giao diện và gửi thông báo.'],
  ], [0.28, 0.72]);
  h2('Nói về cấu hình khi bảo vệ')
  p('backend/server.js đọc MONGO_URI và gọi mongoose.connect trước khi khởi động API. Giá trị dự phòng trong mã trỏ đến MongoDB cục bộ với tên tutor_center. Backend dùng kết nối này để truy vấn dữ liệu cho cả ba vai trò. Khi trình chiếu cấu hình, chỉ cần cho thấy tên cơ sở dữ liệu và các collection.');
  source('backend/server.js, backend/models/, backend/features/enrollments/models/TuitionSettings.js. Tên collection được kiểm tra bằng truy vấn metadata chỉ đọc trên MongoDB cục bộ.');

  h1('21. Sơ đồ dữ liệu và các khóa liên kết');
  table(['Quan hệ', 'Nối qua trường nào'], [
    ['Một học viên có nhiều đăng ký', 'users của học viên chứa enrollments[]. Mỗi phần tử có _id riêng. Đăng ký thuộc về người sở hữu tài liệu users.'],
    ['Nhiều lớp có thể học với cùng một gia sư', 'users.enrollments[].tutorId trỏ đến tutor._id. Khi cần truy vấn theo gia sư, backend tìm các học viên có ít nhất một enrollment chứa tutorId tương ứng.'],
    ['Tài khoản gia sư nối hồ sơ dạy', 'tutor.userId trỏ đến users._id. users.tutorProfileId có thể trỏ ngược tới tutor._id. Một số hồ sơ cũ có thể thiếu một trong hai dấu liên kết. ensureTutorProfile xử lý việc tìm và nối hồ sơ.'],
    ['Một lớp có nhiều buổi và tối đa một bản ghi lương', 'sessions[] và tutorPayout đều nằm trong enrollment. Mỗi buổi có lessonDate. tutorPayout là một đối tượng có thể chưa tồn tại.'],
    ['Một QR dùng cho các lớp chưa thanh toán', 'API đọc bản ghi tuitionsettings có _id = center-tuition. QR được cấu hình dùng chung, không nằm trong từng enrollment.'],
    ['Thông báo hoặc nhật ký liên quan tài khoản', 'notifications.recipientId và admin_audit_logs.actorId trỏ đến users._id. relatedEnrollmentId của thông báo lưu mã lớp dưới dạng chuỗi để xác định nội dung liên quan.'],
  ], [0.34, 0.66]);
  h2('Giải thích hai kiểu liên kết')
  p('Enrollment và buổi học là dữ liệu nhúng vì thường được đọc cùng học viên và lớp. Hồ sơ Tutor là tài liệu được tham chiếu vì nhiều lớp dùng cùng một gia sư. ObjectId của tài khoản Gia sư và ObjectId của hồ sơ Tutor là hai mã khác nhau. ref chỉ mô tả liên kết trong Mongoose. Controller vẫn kiểm tra hồ sơ và quyền sở hữu khi xử lý yêu cầu.');
  h2('Mẫu trả lời trước hội đồng')
  p('“Em lưu enrollment ngay trong users của học viên. Lớp trỏ tới hồ sơ tutor bằng tutorId. Phần học phí, buổi đã dạy và lương nằm trong lớp nên có thể truy theo cùng một mã lớp. QR là cấu hình dùng chung và được lưu riêng.”');
  source('backend/models/User.js, backend/models/Tutor.js, backend/models/Notification.js, backend/models/AdminAuditLog.js, authController.js mục ensureTutorProfile.');

  h1('22. Từ điển dữ liệu của lớp và bản ghi mẫu');
  table(['Nhóm trường trong enrollments[]', 'Ý nghĩa cần giải thích'], [
    ['tutorId, tutorName, subject, className', 'Gia sư, môn và lớp. tutorId phục vụ liên kết dữ liệu. tutorName phục vụ hiển thị.'],
    ['daysOfWeek, startTime, startDate, endDate, timeZone, durationMinutes', 'Hai ngày lặp trong tuần, giờ học, thời hạn, múi giờ và thời lượng. Các ngày lịch lưu dưới dạng YYYY-MM-DD.'],
    ['feePerSession, totalSessions, tuitionFee', 'Đơn giá, số buổi đã thỏa thuận và học phí toàn khóa. Ba giá trị lưu tại lớp để giữ mức giá đã chốt.'],
    ['status và paymentStatus', 'Status trả lời lớp đã duyệt chưa. PaymentStatus trả lời học viên chưa báo, đang chờ hay học phí đã xác nhận.'],
    ['paymentRecipient, paymentMode, paymentSubmittedAt, paidAt, paymentConfirmedBy', 'Nguồn nhận tiền, chế độ thanh toán, thời gian báo chuyển, thời gian duyệt và người duyệt. paidAt của lớp là mốc ứng dụng ghi nhận tiền học.'],
    ['sessions[] và tutorPayout', 'sessions lưu tiến độ theo ngày với completedAt. tutorPayout chứa amount, reference, paidAt và recordedBy của khoản chi đã ghi nhận.'],
  ], [0.42, 0.58]);
  h2('Ví dụ rút gọn sau khi thu học phí và trả lương')
  code('{\n  "_id": "<mã lớp>", "tutorId": "<mã hồ sơ Tutor>",\n  "feePerSession": 200000, "totalSessions": 2, "tuitionFee": 400000,\n  "status": "active", "paymentStatus": "paid",\n  "paymentRecipient": "center", "paymentMode": "manual",\n  "sessions": [<hai ngày khác nhau có completedAt>],\n  "tutorPayout": { "amount": 300000, "reference": "LUONG-DEMO-01" }\n}');
  p('Đây là cấu trúc minh họa. Mã lớp và mã gia sư thật do MongoDB lưu bằng ObjectId. Bản ghi đầy đủ còn có mốc thời gian và người ghi nhận. Lớp đã paid đóng góp 400.000 ₫ vào học phí đã thu, khoản lương đóng góp 300.000 ₫, phần sau trả lương là 100.000 ₫.');
  source('backend/models/User.js mục enrollments, sessions và tutorPayout. backend/models/Tutor.js mục pricePerSession và sessionsPerCourse.');

  h1('23. Các thao tác đọc, ghi và chỉ mục quan trọng');
  h2('Theo dõi cùng một dòng enrollment qua năm bước')
  table(['Khi thao tác', 'Điều thay đổi trong MongoDB'], [
    ['Đăng ký học', 'Thêm enrollment vào users của học viên, gồm lịch và bộ giá đã chốt. status bắt đầu là pending.'],
    ['Nhận lớp', 'Cập nhật status của enrollment thành active. paymentStatus vẫn là unpaid cho tới khi học viên báo chuyển.'],
    ['Báo và duyệt thanh toán', 'Báo chuyển ghi pending_confirmation và paymentSubmittedAt. Admin duyệt ghi paid, paidAt và paymentConfirmedBy.'],
    ['Ghi buổi đã dạy', 'Thêm hoặc cập nhật một phần tử sessions theo lessonDate và lưu completedAt.'],
    ['Ghi đã trả lương', 'Thêm tutorPayout vào đúng lớp. Điều kiện ghi yêu cầu tutorPayout chưa có, nguồn thu hợp lệ và đủ buổi.'],
  ], [0.29, 0.71]);
  p('paymentController dùng MongoDB updateOne để cập nhật một tài liệu users. $elemMatch ràng buộc các điều kiện cùng khớp một enrollment, còn đường dẫn enrollments.$.<trường> chỉ ghi vào phần tử đó. Nếu hai admin cùng ghi lương, sau khi lần thứ nhất ghi tutorPayout, lần còn lại không còn khớp điều kiện trống. Cách này chặn ghi lặp ở cấp tài liệu, kể cả khi hai trình duyệt cùng bấm.');
  h2('Chỉ mục đã kiểm tra ở cơ sở dữ liệu cục bộ');
  bullet('users có chỉ mục duy nhất trên email. tutor có chỉ mục duy nhất dạng sparse trên userId để các hồ sơ đã liên kết không dùng chung tài khoản.');
  bullet('notifications có chỉ mục duy nhất dạng sparse trên dedupeKey để tránh lưu trùng một thông báo có cùng khóa. Chỉ mục recipientId và createdAt hỗ trợ lấy thông báo theo người nhận và thời gian.');
  bullet('admin_audit_logs có chỉ mục action và createdAt. Chỉ mục _id có ở những collection đã kiểm tra. Hiện users chưa có chỉ mục riêng cho enrollments.tutorId hoặc paymentStatus.');
  source('backend/features/enrollments/controllers/paymentController.js mục updateEnrollment. backend/Controllers/authController.js. Chỉ mục đối chiếu từ schema và kết quả indexes() ở MongoDB cục bộ.');

  h1('24. Demo database và câu hỏi bảo vệ');
  h2('Chỉ nhanh dữ liệu trong MongoDB Compass');
  p('Mở database tutor_center trên dữ liệu demo. Trong users tìm một tài khoản học viên, mở enrollments và chọn đúng _id lớp. Trình bày lần lượt ba nhóm: bộ giá đã chốt, paymentStatus và tutorPayout. Chuyển sang tutor và đối chiếu tutor._id với tutorId. Nếu cần minh họa QR, mở bản ghi center-tuition và chỉ vào updatedBy hoặc updatedAt.');
  p('Sau khi báo chuyển, làm mới phần dữ liệu để chỉ paymentStatus = pending_confirmation. Sau khi duyệt, chỉ paidAt và paymentConfirmedBy. Sau khi đủ buổi và ghi lương, chỉ tutorPayout.amount và tutorPayout.paidAt. Dashboard đọc lại các trường này để tổng hợp. paidAt của học phí và paidAt trong tutorPayout là hai mốc khác nhau.');
  h2('Vì sao dashboard thay đổi khi database thay đổi?');
  p('“Backend truy vấn người dùng vai trò học viên và dùng flatMap để lấy các lớp trong enrollments. Sau đó lọc lớp paid có nguồn center, loại test, rồi cộng tiền học và tiền lương đã ghi. API trả kết quả để React hiển thị các thẻ. Dashboard không lưu một tổng doanh thu độc lập.”');
  h2('Khi nào nên tách enrollment hoặc giao dịch ra collection riêng?');
  p('“Nếu một học viên có rất nhiều lớp hoặc cần truy vấn giao dịch toàn hệ thống thường xuyên, mảng nhúng có thể tăng lớn và các phép tổng hợp sẽ tốn công hơn. Khi cần đối soát ngân hàng, hoàn tiền hoặc nhiều đợt trả, em sẽ cân nhắc tách enrollment, khoản thu và khoản chi. Khi đó có thể phân trang, tạo chỉ mục theo ngày và mã giao dịch, đồng thời thiết kế quy tắc cập nhật nhất quán giữa các bản ghi.”');
  h2('Nếu hội đồng hỏi về an toàn dữ liệu');
  p('“Thông tin đăng nhập được băm trước khi lưu. Máy chủ chọn dữ liệu trả theo vai trò. Học viên không nhận thông tin khoản lương hoặc người duyệt học phí trong hồ sơ lớp. Với dữ liệu demo, em dùng bản ghi thử và chỉ trình bày các trường cần thiết cho việc giải thích.”');
  source('backend/middleware/authMiddleware.js, authController.js mục register, getAdminDashboard và enrollmentForStudent, backend/models/User.js.');
};
