import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getTutor } from '../api/tutorApi.js';
import { LEVEL_LABELS } from '../../constants/options.js';
import { avatarUrl } from '../utils/avatarUrl.js';
import './TutorProfile.css';

const formatMoney = (amount) => new Intl.NumberFormat('vi-VN').format(Number(amount || 0));

function InfoItem({ label, children }) {
  return (
    <div className="profile-info-item">
      <span>{label}</span>
      <strong>{children || 'Chưa cập nhật'}</strong>
    </div>
  );
}

/** @param {{ tutorIdProp?: string, onBook?: ((tutor: any) => void) | null }} [props] */
export default function TutorProfile({ tutorIdProp = '', onBook } = {}) {
  const params = useParams();
  const id = tutorIdProp || params.id;
  const [tutor, setTutor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [id, tutor?.avatar]);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      setMissing(true);
      return;
    }
    let active = true;
    setLoading(true);
    setMissing(false);
    setError('');
    getTutor(id)
      .then((data) => {
        if (active) setTutor(data);
      })
      .catch((err) => {
        if (!active) return;
        if (err?.status === 404 || err?.status === 400) {
          setMissing(true);
        } else {
          setError(err?.message || 'Không thể tải hồ sơ gia sư.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, retry]);

  if (loading) {
    return (
      <section className="tutor-profile-page">
        <div className="tc-empty" role="status">Đang tải hồ sơ…</div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="tutor-profile-page">
        <Link className="tc-back" to="/tutors">← Quay lại danh sách</Link>
        <div className="tc-notice error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn-outline-custom" onClick={() => setRetry((value) => value + 1)}>
            Thử lại
          </button>
        </div>
      </section>
    );
  }

  if (missing || !tutor) {
    return (
      <section className="tutor-profile-page">
        <Link className="tc-back" to="/tutors">← Quay lại danh sách</Link>
        <div className="tc-empty">Không tìm thấy gia sư</div>
      </section>
    );
  }

  const stats = tutor.stats || { studentsCount: 0, lessonsCount: 0, responseTime: 'Chưa cập nhật' };
  const ratingValue = Number(tutor.rating || 5);
  const filledStars = Math.max(0, Math.min(5, Math.round(ratingValue)));
  const reviews = Array.isArray(tutor.reviews) ? tutor.reviews : [];
  const achievements = Array.isArray(tutor.achievements) ? tutor.achievements : [];
  const availability = Array.isArray(tutor.availability) ? tutor.availability : [];
  const subjects = Array.isArray(tutor.subjects) ? tutor.subjects : [];
  const areas = Array.isArray(tutor.areas) ? tutor.areas : [];
  const levels = Array.isArray(tutor.levels) ? tutor.levels : [];
  const certificates = Array.isArray(tutor.certificates) ? tutor.certificates : [];

  return (
    <section className="tutor-profile-page">
      <Link className="tc-back" to="/tutors">← Quay lại danh sách</Link>

      <header className="profile-header-card">
        <div className="profile-cover"><span>TRI THỨC · TẬN TÂM · TIẾN BỘ</span></div>
        <div className="profile-identity">
          <div className="profile-identity-left">
            {tutor.avatar && !imgError ? (
              <img
                className="profile-avatar"
                src={avatarUrl(tutor.avatar)}
                alt={`Ảnh đại diện gia sư ${tutor.name}`}
                onError={() => setImgError(true)}
              />
            ) : (
              <span className="profile-avatar profile-avatar-fallback" aria-hidden="true">{tutor.name?.charAt(0) || '?'}</span>
            )}
            <div className="profile-identity-text">
              <h1>{tutor.name}</h1>
              <p>
                {subjects.join(' · ') || 'Đa môn'} <i>•</i> {areas.join(', ') || 'Hà Nội'} <i>•</i> <strong>★ {ratingValue.toFixed(1)}</strong>
              </p>
            </div>
          </div>
          <div className="profile-identity-actions">
            <button
              className="profile-book-button"
              type="button"
              onClick={() => (onBook ? onBook(tutor) : alert('Vui lòng đăng nhập bằng tài khoản học viên để đặt lịch học.'))}
            >
              Đăng ký học
            </button>
          </div>
        </div>
      </header>

      <div className="profile-columns">
        <aside className="profile-sidebar-column">
          <section className="profile-panel profile-personal">
            <h2>Thông tin cá nhân</h2>
            <InfoItem label="Học phí">{formatMoney(tutor.fee)} đ/giờ</InfoItem>
            <InfoItem label="Hình thức dạy">{tutor.mode === 'Cả hai' ? 'Online & Offline' : tutor.mode}</InfoItem>
            <InfoItem label="Kinh nghiệm">{Number(tutor.experienceYears || 0)} năm</InfoItem>
            <InfoItem label="Trình độ / Học vấn">{tutor.education}</InfoItem>
            <InfoItem label="Chứng chỉ">{certificates.join(', ')}</InfoItem>
            <InfoItem label="Khu vực dạy">{areas.join(', ')}</InfoItem>
            <InfoItem label="Môn dạy">{subjects.join(', ')}</InfoItem>
            <InfoItem label="Cấp lớp">{levels.map((level) => LEVEL_LABELS[level] || level).join(', ')}</InfoItem>
            <InfoItem label="Chuyên ngành">{tutor.major}</InfoItem>

            <div className="profile-rating-summary">
              <strong className="profile-rating-score">{ratingValue.toFixed(1)}</strong>
              <div className="profile-rating-meta">
                <div className="profile-rating-stars" aria-label={`Đánh giá ${ratingValue.toFixed(1)} trên 5 sao`}>
                  {Array.from({ length: 5 }, (_, index) => (
                    <span key={index} className={index < filledStars ? 'filled' : ''}>★</span>
                  ))}
                </div>
                <span>{reviews.length} đánh giá</span>
              </div>
            </div>
          </section>
        </aside>

        <div className="profile-main-column">
          <section className="profile-panel profile-activity">
            <h2>Tổng quan hoạt động</h2>
            <div className="profile-stats">
              <article><strong>{stats.studentsCount}</strong><span>Học viên đã dạy</span></article>
              <article><strong>{stats.lessonsCount}</strong><span>Buổi đã hoàn thành</span></article>
              <article><strong>{stats.responseTime}</strong><span>Thời gian phản hồi</span></article>
            </div>
          </section>

          <section className="profile-panel profile-content-section">
            <h2>Giới thiệu &amp; phương pháp giảng dạy</h2>
            <p>{tutor.bio || 'Gia sư chưa cập nhật phần giới thiệu.'}</p>
            {tutor.teachingStyle && <p>{tutor.teachingStyle}</p>}
          </section>

          <section className="profile-panel profile-content-section">
            <h2>Thành tích nổi bật</h2>
            {achievements.length > 0 ? (
              <ul className="profile-achievements">
                {achievements.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}
              </ul>
            ) : (
              <p>Chưa cập nhật thành tích nổi bật.</p>
            )}
          </section>

          <section className="profile-panel profile-content-section">
            <h2>Lịch rảnh trong tuần</h2>
            <div className="profile-schedule">
              {availability.length > 0 ? (
                availability.map((slot, index) => (
                  <span key={`${slot.day}-${slot.shift}-${index}`}>{slot.day} · {slot.shift}</span>
                ))
              ) : (
                <span>Lịch linh hoạt</span>
              )}
            </div>
            <p className="profile-note">Có thể chọn ca phù hợp khi đăng ký học thử.</p>
          </section>

          <section className="profile-panel profile-content-section">
            <h2>Đánh giá từ học viên</h2>
            {reviews.length > 0 ? (
              <div className="profile-reviews">
                {reviews.map((review, index) => (
                  <article key={`${review.studentName}-${index}`}>
                    <div className="profile-review-head">
                      <strong>{review.studentName}</strong>
                      <span>★ {Number(review.rating).toFixed(1)} <i>·</i> {review.date}</span>
                    </div>
                    <p>{review.comment}</p>
                  </article>
                ))}
              </div>
            ) : (
              <p>Chưa có đánh giá từ học viên.</p>
            )}
          </section>
        </div>
      </div>
    </section>
  );
}
