import { useNavigate } from 'react-router-dom';

export type StudentPaymentEnrollment = {
  _id: string;
  className: string;
  subject: string;
  tutorName: string;
  feePerSession?: number;
  totalSessions?: number;
  tuitionFee?: number;
  paymentStatus?: 'unpaid' | 'pending_confirmation' | 'paid';
  paymentSubmittedAt?: string | null;
  paidAt?: string | null;
  status?: string;
};

const formatVnd = (amount: number) => `${Number(amount || 0).toLocaleString('vi-VN')} ₫`;

export default function StudentPayments({ enrollments }: { enrollments: StudentPaymentEnrollment[] }) {
  const navigate = useNavigate();
  const courses = enrollments.filter((item) => item.status !== 'rejected');

  return (
    <section className="student-courses-panel">
      <h2>Học phí</h2>
      {courses.length === 0 ? <p>Bạn chưa đăng ký lớp học.</p> : (
        <div className="student-enrollment-list">
          {courses.map((item) => (
            <article className="student-enrollment-card" key={item._id}>
              <strong>{item.className} · {item.subject}</strong>
              <p>Gia sư: {item.tutorName}</p>
              {Number(item.tuitionFee) > 0 && Number(item.feePerSession) > 0 && Number(item.totalSessions) > 0 ? (
                <p>{item.totalSessions} buổi × {formatVnd(item.feePerSession || 0)} = <strong>{formatVnd(item.tuitionFee || 0)}</strong></p>
              ) : (
                <p style={{ color: '#a16207' }}>Chưa có học phí. Vui lòng liên hệ trung tâm.</p>
              )}
              <p><strong>{item.status === 'pending' ? 'Chờ duyệt lớp' : item.paymentStatus === 'paid' ? 'Đã xác nhận học phí' : item.paymentStatus === 'pending_confirmation' ? 'Chờ xác nhận chuyển khoản' : 'Chưa thanh toán'}</strong>{item.paidAt ? ` · ${new Date(item.paidAt).toLocaleString('vi-VN')}` : item.paymentSubmittedAt ? ` · Gửi lúc ${new Date(item.paymentSubmittedAt).toLocaleString('vi-VN')}` : ''}</p>
              {(item.paymentStatus || 'unpaid') === 'unpaid' && item.status === 'active' && (
                <button className="btn-primary-custom" disabled={!(Number(item.tuitionFee) > 0)} onClick={() => navigate(`/payment/${item._id}`)}>
                  Thanh toán
                </button>
              )}
              {item.paymentStatus === 'pending_confirmation' && <small>Lịch học sẽ mở sau khi trung tâm xác nhận học phí.</small>}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
