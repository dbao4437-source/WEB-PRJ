<<<<<<< HEAD
import { ArrowUpRight, BadgeCheck, Clock3, GraduationCap, Sparkles, Wallet } from 'lucide-react';
=======
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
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
<<<<<<< HEAD
  const totalDue = courses.reduce(
    (total, item) => total + (
      item.status === 'active' && (item.paymentStatus || 'unpaid') === 'unpaid'
        ? Number(item.tuitionFee) || 0
        : 0
    ),
    0,
  );
  const totalPaid = courses.reduce(
    (total, item) => total + (item.paymentStatus === 'paid' ? Number(item.tuitionFee) || 0 : 0),
    0,
  );
  const waitingCount = courses.filter(
    (item) => item.status === 'pending' || item.paymentStatus === 'pending_confirmation',
  ).length;

  return (
    <section className="student-courses-panel">
      <header className="student-payments-overview">
        <div className="student-payments-overview-copy">
          <span className="student-payments-kicker"><Sparkles size={14} /> TUTORCENTER <i /> LEARNING FINANCE</span>
          <h2>Đầu tư cho <span>hành trình học tập</span></h2>
          <p>Theo dõi học phí, thanh toán và tiến độ các lớp học của bạn.</p>
          <div className="student-payments-overview-amount">
            <small>TỔNG CẦN THANH TOÁN</small>
            <strong>{formatVnd(totalDue)}</strong>
          </div>
          <div className="student-payments-overview-metrics">
            <div>
              <span><BadgeCheck size={14} /> Đã thanh toán</span>
              <strong>{formatVnd(totalPaid)}</strong>
            </div>
            <div>
              <span><Clock3 size={14} /> Đang xử lý</span>
              <strong>{waitingCount} lớp</strong>
            </div>
          </div>
        </div>
        <div className="student-payments-overview-art" aria-hidden="true">
          <div className="student-payments-orbit" />
          <div className="student-payments-visual-card">
            <div className="student-payments-visual-top">
              <span>LEARNING WALLET</span>
              <span className="student-payments-visual-live"><i /> ACTIVE</span>
            </div>
            <div className="student-payments-visual-icon"><Wallet size={22} /></div>
            <span className="student-payments-visual-label">Kế hoạch học tập</span>
            <div className="student-payments-visual-bars"><i /><i /><i /><i /><i /><i /><i /></div>
            <div className="student-payments-visual-bottom"><span>LEARN</span><span>GROW</span><span>ACHIEVE</span></div>
          </div>
          <div className="student-payments-floating-note">
            <GraduationCap size={19} />
            <span><strong>Chủ động học tập</strong><small>Kiến tạo kết quả tốt</small></span>
          </div>
        </div>
      </header>
      <div className="student-payments-list-heading">
        <div>
          <span>CHI TIẾT THANH TOÁN</span>
          <h3>Lớp học của bạn</h3>
        </div>
        <span className="student-courses-count">{courses.length} lớp học</span>
      </div>
      {courses.length === 0 ? <p>Bạn chưa đăng ký lớp học.</p> : (
        <div className="student-enrollment-list">
          {courses.map((item) => {
            const paymentStatus = item.paymentStatus || 'unpaid';
            const status = item.status === 'pending' ? 'pending' : paymentStatus;
            const statusLabel = item.status === 'pending'
              ? 'Chờ duyệt lớp'
              : paymentStatus === 'paid'
                ? 'Đã thanh toán'
                : paymentStatus === 'pending_confirmation'
                  ? 'Chờ xác nhận'
                  : 'Chưa thanh toán';
            const paymentDate = item.paidAt
              ? `Đã thanh toán ${new Date(item.paidAt).toLocaleString('vi-VN')}`
              : item.paymentSubmittedAt
                ? `Đã gửi xác nhận ${new Date(item.paymentSubmittedAt).toLocaleString('vi-VN')}`
                : '';

            return (
              <article className={`student-enrollment-card is-${status}`} key={item._id}>
                <header className="student-enrollment-card-header">
                  <div>
                    <span className="student-enrollment-class">LỚP {item.className}</span>
                    <h3>{item.subject}</h3>
                  </div>
                  <span className={`student-enrollment-status is-${status}`}>
                    {statusLabel}
                  </span>
                </header>
                <div className="student-enrollment-tutor">
                  <span className="student-enrollment-tutor-icon"><GraduationCap size={17} /></span>
                  <div><small>GIA SƯ</small><strong>{item.tutorName}</strong></div>
                </div>
                {Number(item.tuitionFee) > 0 && Number(item.feePerSession) > 0 && Number(item.totalSessions) > 0 ? (
                  <div className="student-enrollment-price">
                    <span>{item.totalSessions} buổi × {formatVnd(item.feePerSession || 0)}</span>
                    <strong>{formatVnd(item.tuitionFee || 0)}</strong>
                  </div>
                ) : (
                  <p className="student-enrollment-unpriced">Chưa có học phí. Vui lòng liên hệ trung tâm.</p>
                )}
                {paymentDate && <small className="student-enrollment-payment-date">{paymentDate}</small>}
                {(paymentStatus === 'unpaid' && item.status === 'active') && (
                  <button className="btn-primary-custom student-enrollment-pay" disabled={!(Number(item.tuitionFee) > 0)} onClick={() => navigate(`/payment/${item._id}`)}>
                    Thanh toán học phí <ArrowUpRight size={16} />
                  </button>
                )}
                {paymentStatus === 'pending_confirmation' && (
                  <small className="student-enrollment-note">Lịch học sẽ mở sau khi trung tâm xác nhận học phí.</small>
                )}
              </article>
            );
          })}
=======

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
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
        </div>
      )}
    </section>
  );
}
