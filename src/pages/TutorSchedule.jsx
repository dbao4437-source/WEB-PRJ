import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getMyTutorProfile, getTutor, updateAvailability } from '../api/tutorApi.js';
import AvailabilityGrid from '../components/AvailabilityGrid.jsx';
import './TutorSchedule.css';

export default function TutorSchedule() {
  const { user } = useAuth();
  const [tutorId, setTutorId] = useState(user?.tutorId || '');
  const [busySlots, setBusySlots] = useState([]);
  const [bookedSlots, setBookedSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    async function load() {
      let targetId = user?.tutorId || '';
      if (!targetId) {
        const myProfile = await getMyTutorProfile();
        targetId = String(myProfile?.id || myProfile?._id || '');
      }
      if (!targetId) {
        throw new Error('Tài khoản chưa liên kết hồ sơ gia sư.');
      }
      if (alive) setTutorId(targetId);
      const t = await getTutor(targetId);
      if (alive) {
        setBusySlots(Array.isArray(t?.busySlots) ? t.busySlots : []);
        setBookedSlots(Array.isArray(t?.bookedSlots) ? t.bookedSlots : []);
      }
    }
    load()
      .catch((e) => {
        if (alive) setError(e?.message || 'Không thể tải lịch dạy.');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [user?.tutorId, retryCount]);

  async function save() {
    if (!tutorId) return;
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const updated = await updateAvailability(tutorId, { busySlots });
      setBusySlots(Array.isArray(updated?.busySlots) ? updated.busySlots : busySlots);
      setBookedSlots(Array.isArray(updated?.bookedSlots) ? updated.bookedSlots : bookedSlots);
      setMessage('Đã lưu lịch thành công.');
    } catch (e) {
      setError(e?.message || 'Không lưu được lịch.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="tutor-schedule-page">
      <div className="student-banner">
        <span className="banner-tag">Khu vực gia sư</span>
        <h1>Lịch dạy của tôi</h1>
        <p>Đánh dấu các buổi bạn đã có lịch. Những ô bỏ trống sẽ là lịch rảnh hiển thị để học viên đăng ký.</p>
      </div>

      <section className="tutor-schedule-panel">
        <div className="tutor-schedule-head">
          <h2>Lịch dạy trong tuần</h2>
          <Link className="tutor-schedule-back" to="/?tab=schedule">Mở trong bảng điều khiển →</Link>
        </div>

        <div className="tutor-availability-legend" aria-label="Chú thích trạng thái ô lịch">
          <span className="legend-empty">— : Đang rảnh (học viên có thể đăng ký)</span>
          <span className="legend-free">Có lịch : Tự đánh dấu bận</span>
          <span className="legend-booked">Có lịch : Đã có lớp học viên</span>
        </div>

        {loading && <p className="tutor-schedule-status" role="status">Đang tải lịch…</p>}
        {!loading && error && (
          <div className="tutor-schedule-error" role="alert">
            <span>{error}</span>
            <button type="button" className="btn-outline-custom" onClick={() => setRetryCount((c) => c + 1)}>
              Thử lại
            </button>
          </div>
        )}
        {!loading && !error && (
          <AvailabilityGrid
            className="tutor-availability-theme-blue"
            busySlots={busySlots}
            bookedSlots={bookedSlots}
            onChange={(next) => {
              setBusySlots(next);
              setMessage('');
            }}
          />
        )}

        {message && <p className="tutor-schedule-success" role="status">{message}</p>}

        <button
          type="button"
          className="btn-primary-custom tutor-schedule-save"
          onClick={save}
          disabled={loading || saving || !tutorId}
        >
          {saving ? 'Đang lưu…' : 'Lưu lịch'}
        </button>
      </section>
    </div>
  );
}
