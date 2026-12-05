import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Wallet } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import '../enrollments.css';

type PaymentEnrollment = {
  _id: string;
  className: string;
  subject: string;
  tutorName: string;
  tuitionFee: number;
  paymentStatus: 'unpaid' | 'pending_confirmation' | 'paid';
  qrImage: string;
};

export default function TuitionPayment() {
  const { enrollmentId = '' } = useParams();
  const navigate = useNavigate();
  const [enrollment, setEnrollment] = useState<PaymentEnrollment | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const paymentUrl = `https://web-prj-2eg8.onrender.com/api/auth/enrollments/${enrollmentId}`;

  const loadPayment = useCallback(async (signal: AbortSignal, showError: boolean) => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login', { replace: true });
      return;
    }
    try {
      const response = await fetch(`${paymentUrl}/payment-instructions`, {
        headers: { Authorization: `Bearer ${token}` },
        signal,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Không tải được học phí.');
      if (!signal.aborted) setEnrollment(result.data.enrollment);
    } catch (loadError) {
      if (showError && !signal.aborted) {
        setError(loadError instanceof Error ? loadError.message : 'Không tải được học phí.');
      }
    }
  }, [navigate, paymentUrl]);

  useEffect(() => {
    const controller = new AbortController();
    setEnrollment(null);
    setError('');
    void loadPayment(controller.signal, true);
    return () => controller.abort();
  }, [loadPayment]);

  const paymentStatus = enrollment?.paymentStatus;
  useEffect(() => {
    if (paymentStatus !== 'pending_confirmation') return;
    const controller = new AbortController();
    const timer = window.setInterval(() => void loadPayment(controller.signal, false), 15000);
    return () => {
      window.clearInterval(timer);
      controller.abort();
    };
  }, [loadPayment, paymentStatus]);

  const submitTransfer = async () => {
    if (busy || enrollment?.paymentStatus !== 'unpaid' || !enrollment.qrImage) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`${paymentUrl}/pay`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Không gửi được xác nhận chuyển khoản.');
      setEnrollment({ ...enrollment, paymentStatus: 'pending_confirmation', qrImage: '' });
    } catch (paymentError) {
      setError(paymentError instanceof Error ? paymentError.message : 'Không gửi được xác nhận chuyển khoản.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="tuition-checkout">
      <section className="tuition-checkout-card">
        <button type="button" className="tuition-checkout-back" onClick={() => navigate('/', { state: { studentTab: 'payments' } })}>
          <ArrowLeft size={17} /> Về danh sách học phí
        </button>
        <header className="tuition-checkout-heading">
          <Wallet size={24} />
          <div><h1>Thanh toán học phí</h1><p>Chuyển khoản vào mã QR của trung tâm NHB Education.</p></div>
        </header>
        {error && <p className="tuition-checkout-error" role="alert">{error}</p>}
        {!enrollment && !error && <p role="status">Đang tải thông tin thanh toán…</p>}
        {enrollment && (
          <>
            <div className="tuition-checkout-summary">
              <strong>{enrollment.className} · {enrollment.subject}</strong>
              <span>Gia sư {enrollment.tutorName}</span>
              <b>{Number(enrollment.tuitionFee || 0).toLocaleString('vi-VN')} ₫</b>
            </div>
            {enrollment.paymentStatus === 'paid' && <p className="tuition-checkout-success" role="status">Học phí đã được xác nhận. Bạn có thể mở lịch học và tài liệu.</p>}
            {enrollment.paymentStatus === 'pending_confirmation' && <p role="status">Đang chờ quản trị viên kiểm tra và xác nhận khoản chuyển.</p>}
            {enrollment.paymentStatus === 'unpaid' && (
              enrollment.qrImage && enrollment.tuitionFee > 0 ? (
                <div className="tuition-checkout-transfer">
                  <img src={enrollment.qrImage} alt="Mã QR nhận học phí của NHB Education" />
                  <p>Nhập đúng số tiền và nội dung chuyển khoản <code>TC-{enrollment._id.slice(-8).toUpperCase()}</code> trong ứng dụng ngân hàng.</p>
                  <button type="button" className="tuition-primary" disabled={busy} onClick={() => void submitTransfer()}>
                    {busy ? 'Đang gửi…' : 'Tôi đã chuyển khoản'}
                  </button>
                </div>
              ) : <p>{enrollment.tuitionFee > 0 ? 'Trung tâm chưa cài đặt mã QR nhận học phí.' : 'Lớp chưa có học phí hợp lệ.'}</p>
            )}
          </>
        )}
      </section>
    </main>
  );
}
