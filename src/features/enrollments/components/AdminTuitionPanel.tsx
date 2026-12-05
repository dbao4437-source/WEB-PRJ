import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Check, ImageUp, QrCode, ReceiptText, RefreshCw, Wallet } from 'lucide-react';
import type { AdminEnrollment } from '../../../AdminDashboard';
import '../enrollments.css';

const tuitionApi = 'https://web-prj-2eg8.onrender.com/api/auth/admin';
const qrEndpoint = '/tuition/qr';
const formatVnd = (amount = 0) => `${amount.toLocaleString('vi-VN')} ₫`;
const formatDate = (value: string) => new Date(value).toLocaleString('vi-VN');
const transferCode = (id: string) => `TC-${id.slice(-8).toUpperCase()}`;
const paymentPath = (item: AdminEnrollment) => `/students/${item.studentId}/enrollments/${item._id}`;

function getPayoutProgress(item: AdminEnrollment) {
  const completed = new Set(item.sessions
    .filter((session) => session.completedAt && session.lessonDate)
    .map((session) => session.lessonDate)).size;
  const total = item.totalSessions || 0;
  const hasTotal = Number.isInteger(total) && total > 0;
  return { completed, total, hasTotal, ready: hasTotal && completed >= total };
}

type Panel = 'qr' | 'transfers' | 'payouts';
type PanelFeedback = { panel: Panel; text: string; tone: 'error' | 'success' };

function FinanceFeedback({ panel, feedback }: { panel: Panel; feedback: PanelFeedback | null }) {
  if (feedback?.panel !== panel) return null;
  return <p className={`tuition-checkout-${feedback.tone}`} role={feedback.tone === 'error' ? 'alert' : 'status'}>{feedback.text}</p>;
}

async function financeRequest(path: string, payload?: object, signal?: AbortSignal) {
  const response = await fetch(`${tuitionApi}${path}`, {
    method: payload ? 'PUT' : 'GET',
    headers: {
      Authorization: `Bearer ${localStorage.getItem('token')}`,
      ...(payload ? { 'Content-Type': 'application/json' } : {}),
    },
    body: payload ? JSON.stringify(payload) : undefined,
    signal,
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || 'Không thể cập nhật dữ liệu tài chính.');
  return result;
}

export default function AdminTuitionPanel({
  enrollments, onRefresh,
}: {
  enrollments: AdminEnrollment[];
  onRefresh: () => Promise<void>;
}) {
  const [savedQr, setSavedQr] = useState('');
  const [qrDraft, setQrDraft] = useState<{ image: string; name: string } | null>(null);
  const [qrStatus, setQrStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [readingQr, setReadingQr] = useState(false);
  const [busy, setBusy] = useState<Panel | 'refresh' | null>(null);
  const [feedback, setFeedback] = useState<PanelFeedback | null>(null);
  const [payoutEnrollmentId, setPayoutEnrollmentId] = useState('');
  const [amount, setAmount] = useState('');
  const [reference, setReference] = useState('');
  const qrInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    financeRequest(qrEndpoint, undefined, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setSavedQr(result.data.qrImage || '');
        setQrStatus('ready');
      })
      .catch((loadError) => {
        if (controller.signal.aborted) return;
        setQrStatus('error');
        setFeedback({ panel: 'qr', tone: 'error', text: loadError.message || 'Không thể tải mã QR.' });
      });
    return () => controller.abort();
  }, []);

  const pending = enrollments.filter((item) => item.status === 'active' && item.paymentStatus === 'pending_confirmation');
  const centerPaid = enrollments.filter((item) => item.paymentStatus === 'paid'
    && item.paymentRecipient === 'center' && item.paymentMode !== 'test');
  const unpaidTutors = centerPaid.filter((item) => !item.tutorPayout);
  const paidTutors = centerPaid.filter((item) => item.tutorPayout)
    .sort((a, b) => (b.tutorPayout?.paidAt || '').localeCompare(a.tutorPayout?.paidAt || ''));

  const send = async (panel: Panel, path: string, payload: object, success: string, onSaved?: () => void) => {
    setBusy(panel);
    setFeedback(null);
    try {
      await financeRequest(path, payload);
      onSaved?.();
      setFeedback({ panel, tone: 'success', text: success });
      if (panel !== 'qr') await onRefresh();
    } catch (requestError) {
      setFeedback({ panel, tone: 'error', text: requestError instanceof Error ? requestError.message : 'Không thể lưu thay đổi.' });
    } finally {
      setBusy(null);
    }
  };

  const refreshTransfers = async () => {
    setBusy('refresh');
    try {
      await onRefresh();
    } finally {
      setBusy(null);
    }
  };

  const chooseQr = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setFeedback(null);
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size === 0 || file.size > 2 * 1024 * 1024) {
      setFeedback({ panel: 'qr', tone: 'error', text: 'Chọn ảnh PNG, JPG hoặc WebP tối đa 2 MB.' });
      return;
    }
    setReadingQr(true);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setQrDraft({ image: reader.result, name: file.name });
    };
    reader.onerror = () => setFeedback({ panel: 'qr', tone: 'error', text: 'Không thể đọc ảnh đã chọn.' });
    reader.onloadend = () => setReadingQr(false);
    reader.readAsDataURL(file);
  };

  const saveQr = () => {
    if (!qrDraft) return;
    void send('qr', qrEndpoint, { qrImage: qrDraft.image }, 'Đã lưu mã QR nhận học phí.', () => {
      setSavedQr(qrDraft.image);
      setQrDraft(null);
      setQrStatus('ready');
    });
  };

  const reviewTransfer = (item: AdminEnrollment, decision: 'confirm' | 'retry') => {
    const prompt = decision === 'retry'
      ? `Đưa học phí lớp ${item.subject} về chưa thanh toán để học viên có thể gửi lại?`
      : item.paymentRecipient === 'center'
        ? `Xác nhận trung tâm đã nhận ${formatVnd(item.tuitionFee)} với nội dung ${transferCode(item._id)}?`
        : `Xác nhận học viên đã trả trực tiếp cho gia sư theo luồng cũ của lớp ${item.subject}?`;
    if (!window.confirm(prompt)) return;
    void send('transfers', `${paymentPath(item)}/payment/review`, { decision }, decision === 'confirm'
      ? 'Đã xác nhận học phí và mở quyền truy cập lớp.'
      : 'Đã trả về trạng thái chưa thanh toán.');
  };

  const recordPayout = (event: FormEvent<HTMLFormElement>, item: AdminEnrollment) => {
    event.preventDefault();
    if (!getPayoutProgress(item).ready) {
      setFeedback({ panel: 'payouts', tone: 'error', text: 'Lớp cần hoàn thành đủ số buổi trước khi trả lương.' });
      return;
    }
    const payoutAmount = Number(amount);
    if (!Number.isSafeInteger(payoutAmount) || payoutAmount <= 0 || payoutAmount > (item.tuitionFee || 0)
      || !reference.trim()) {
      setFeedback({ panel: 'payouts', tone: 'error', text: 'Nhập số tiền trong phạm vi học phí đã thu và mã giao dịch.' });
      return;
    }
    if (!window.confirm(`Ghi nhận đã trả ${formatVnd(payoutAmount)} cho ${item.tutorName}?`)) return;
    void send('payouts', `${paymentPath(item)}/payout`, { amount: payoutAmount, reference: reference.trim() },
      'Đã hoàn thành trả lương.', () => setPayoutEnrollmentId(''));
  };

  const qrImage = qrDraft?.image || savedQr;

  return (
    <div className="tuition-admin-panel">
      <section className="admin-panel tuition-finance-section tuition-qr-panel" aria-labelledby="tuition-qr-title">
        <div className="tuition-qr-content">
          <header className="tuition-section-heading">
            <span className="tuition-section-icon"><QrCode size={21} aria-hidden="true" /></span>
            <h3 id="tuition-qr-title">QR nhận học phí</h3>
            <span className={`tuition-status-pill${!qrDraft && savedQr ? ' is-ready' : ''}`}>
              {qrDraft ? 'Chưa lưu' : savedQr ? 'Đang sử dụng' : qrStatus === 'loading' ? 'Đang tải…' : qrStatus === 'error' ? 'Chưa tải được' : 'Chưa thiết lập'}
            </span>
          </header>
          <p>Học viên dùng mã này để chuyển học phí vào tài khoản trung tâm.</p>
          <input ref={qrInput} type="file" accept="image/png,image/jpeg,image/webp" aria-label="Chọn ảnh QR"
            hidden disabled={Boolean(busy) || readingQr || qrStatus === 'loading'} onChange={chooseQr} />
          <div className="tuition-finance-actions">
            <button type="button" className={qrDraft ? 'tuition-secondary' : 'tuition-primary'}
              disabled={Boolean(busy) || readingQr || qrStatus === 'loading'} onClick={() => qrInput.current?.click()}>
              <ImageUp size={16} aria-hidden="true" /> {readingQr ? 'Đang đọc ảnh…' : qrImage ? 'Đổi ảnh QR' : 'Chọn ảnh QR'}
            </button>
            {qrDraft && <>
              <button type="button" className="tuition-primary" disabled={Boolean(busy) || readingQr} onClick={saveQr}>
                <Check size={16} aria-hidden="true" /> {busy === 'qr' ? 'Đang lưu…' : 'Lưu mã QR'}
              </button>
              <button type="button" className="tuition-text-button" disabled={Boolean(busy) || readingQr} onClick={() => {
                setQrDraft(null);
                setFeedback(null);
              }}>Hủy</button>
            </>}
          </div>
          {qrDraft ? <small className="tuition-qr-file">{qrDraft.name}</small>
            : <small className="tuition-qr-file">PNG, JPG hoặc WebP · tối đa 2 MB</small>}
          <FinanceFeedback panel="qr" feedback={feedback} />
        </div>
        <div className="tuition-qr-preview">
          {qrImage ? <figure><img src={qrImage} alt={qrDraft ? 'Xem trước mã QR' : 'Mã QR nhận học phí hiện tại'} />
            <figcaption>{qrDraft ? 'Xem trước' : 'Mã QR hiện tại'}</figcaption></figure> : (
            <div className="tuition-qr-placeholder">
              <QrCode size={36} aria-hidden="true" />
              <span>{qrStatus === 'loading' ? 'Đang tải mã QR…' : 'Chưa có ảnh QR'}</span>
            </div>
          )}
        </div>
      </section>

      <div className="tuition-worklist">
        <section className="admin-panel tuition-finance-section" aria-labelledby="tuition-transfers-title">
          <header className="tuition-section-heading">
            <span className="tuition-section-icon"><ReceiptText size={21} aria-hidden="true" /></span>
            <h3 id="tuition-transfers-title">Xác nhận học phí</h3>
            {pending.length > 0 && <span className="tuition-count" aria-label={`${pending.length} khoản chờ`}>{pending.length}</span>}
            <button type="button" className="tuition-secondary tuition-refresh" disabled={Boolean(busy)} onClick={() => void refreshTransfers()}>
              <RefreshCw size={15} aria-hidden="true" /> {busy === 'refresh' ? 'Đang tải…' : 'Làm mới'}
            </button>
          </header>
          <FinanceFeedback panel="transfers" feedback={feedback} />
          {pending.length === 0 ? (
            <div className="tuition-empty"><Check size={19} aria-hidden="true" /><p>Chưa có khoản chuyển chờ xác nhận.</p></div>
          ) : (
            <div className="tuition-finance-list">
              {pending.map((item) => (
                <article key={item._id} className="tuition-finance-card">
                  <div className="tuition-record-heading">
                    <div><h4>{item.studentName} · {item.subject}</h4><p>Gia sư {item.tutorName}</p></div>
                    <strong>{formatVnd(item.tuitionFee)}</strong>
                  </div>
                  <div className="tuition-record-details">
                    <code>{transferCode(item._id)}</code>
                    {item.paymentSubmittedAt && <time dateTime={item.paymentSubmittedAt}>{formatDate(item.paymentSubmittedAt)}</time>}
                    {item.paymentRecipient !== 'center' && <span>Chuyển trực tiếp cho gia sư</span>}
                  </div>
                  <div className="tuition-finance-actions">
                    <button type="button" className="tuition-primary" disabled={Boolean(busy)} onClick={() => reviewTransfer(item, 'confirm')}>
                      <Check size={16} aria-hidden="true" /> {item.paymentRecipient === 'center' ? 'Xác nhận đã thu' : 'Xác nhận gia sư đã nhận'}
                    </button>
                    <button type="button" className="tuition-secondary" disabled={Boolean(busy)} onClick={() => reviewTransfer(item, 'retry')}>Yêu cầu gửi lại</button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="admin-panel tuition-finance-section" aria-labelledby="tuition-payouts-title">
          <header className="tuition-section-heading">
            <span className="tuition-section-icon"><Wallet size={21} aria-hidden="true" /></span>
            <h3 id="tuition-payouts-title">Trả lương gia sư</h3>
            {unpaidTutors.length > 0 && <span className="tuition-count" aria-label={`${unpaidTutors.length} lớp chờ trả lương`}>{unpaidTutors.length}</span>}
          </header>
          <FinanceFeedback panel="payouts" feedback={feedback} />
          {unpaidTutors.length === 0 ? (
            <div className="tuition-empty"><Wallet size={18} aria-hidden="true" /><p>Chưa có lớp cần trả lương.</p></div>
          ) : (
            <div className="tuition-finance-list">
              {unpaidTutors.map((item) => {
                const { completed, total, hasTotal, ready } = getPayoutProgress(item);
                return <article key={item._id} className="tuition-finance-card">
                  <div className="tuition-record-heading">
                    <div><h4>{item.tutorName} · {item.subject}</h4><p>Học viên {item.studentName}</p></div>
                    <div className="tuition-record-amount"><small>Học phí đã thu</small><strong>{formatVnd(item.tuitionFee)}</strong></div>
                  </div>
                  <p className="tuition-record-details">
                    {hasTotal ? `Đã dạy ${completed}/${total} buổi` : `Đã dạy ${completed} buổi · Chưa có tổng số buổi`}
                    {ready && <span className="tuition-status-pill is-ready">Đã dạy xong</span>}
                  </p>
                  {ready && (payoutEnrollmentId === item._id ? (
                    <form className="tuition-payout-form" onSubmit={(event) => recordPayout(event, item)}>
                      <label>Số tiền trả (VND)<input type="number" required min={1} max={item.tuitionFee} step={1} value={amount} onChange={(event) => setAmount(event.target.value)} /></label>
                      <label>Mã giao dịch<input type="text" required maxLength={120} value={reference} onChange={(event) => setReference(event.target.value)} /></label>
                      <div className="tuition-finance-actions">
                        <button className="tuition-primary" disabled={Boolean(busy)}>{busy === 'payouts' ? 'Đang lưu…' : 'Xác nhận đã trả'}</button>
                        <button type="button" className="tuition-text-button" disabled={Boolean(busy)} onClick={() => setPayoutEnrollmentId('')}>Hủy</button>
                      </div>
                    </form>
                  ) : <div className="tuition-finance-actions">
                    <button type="button" className="tuition-primary" disabled={Boolean(busy)} onClick={() => {
                      setPayoutEnrollmentId(item._id);
                      setAmount('');
                      setReference('');
                      setFeedback(null);
                    }}><Check size={16} aria-hidden="true" /> Hoàn thành trả lương</button>
                  </div>)}
                </article>;
              })}
            </div>
          )}
          {paidTutors.length > 0 && <div className="tuition-payment-history">
            <h4>Lịch sử trả lương</h4>
            <div className="tuition-finance-list">
              {paidTutors.map((item) => item.tutorPayout && (
                <article key={item._id} className="tuition-finance-card">
                  <div className="tuition-record-heading">
                    <div><h4>{item.tutorName} · {item.subject}</h4><p>Học viên {item.studentName}</p></div>
                    <strong>{formatVnd(item.tutorPayout.amount)}</strong>
                  </div>
                  <div className="tuition-record-details">
                    <time dateTime={item.tutorPayout.paidAt}>{formatDate(item.tutorPayout.paidAt)}</time>
                    <code>{item.tutorPayout.reference}</code>
                  </div>
                </article>
              ))}
            </div>
          </div>}
        </section>
      </div>
    </div>
  );
}
