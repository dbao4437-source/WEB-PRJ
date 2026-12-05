import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, CalendarDays, MapPin, Star } from 'lucide-react';
import { avatarUrl } from '../utils/avatarUrl.js';

const SHORT_LEVEL_LABELS = {
  'Cấp 1 (Tiểu học)': 'Cấp 1',
  'Tiểu học': 'Cấp 1',
  'Cấp 2 (THCS)': 'Cấp 2',
  'THCS': 'Cấp 2',
  'Cấp 3 (THPT)': 'Cấp 3',
  'THPT': 'Cấp 3',
};

export default function TutorCard({ tutor }) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [tutor.avatar]);

  const subjects = tutor.subjects || [];
  const visibleSubjects = subjects.slice(0, 2);
  const extraSubjectsCount = Math.max(0, subjects.length - 2);

  const levelsText = (tutor.levels || [])
    .map((level) => SHORT_LEVEL_LABELS[level] || level)
    .join(' · ');

  const locations = tutor.areas || [];
  const locationText = locations.length
    ? `${locations[0]}${locations.length > 1 ? ` +${locations.length - 1}` : ''}`
    : 'Hà Nội';

  const availability = tutor.availability || [];
  const visibleSlots = availability.slice(0, 3);
  const extraSlots = availability.slice(3);
  const extraSlotsTitle = extraSlots.map((slot) => `${slot.day} · ${slot.shift}`).join(', ');
  const ratingText = Number(tutor.rating || 5).toFixed(1);
  const feeValue = Number(tutor.fee || 0);

  return (
    <article className="tc-tutor-card">
      <div className="tc-card-head">
        {tutor.avatar && !imgError ? (
          <img
            className="tc-card-avatar"
            src={avatarUrl(tutor.avatar)}
            alt={tutor.name}
            onError={() => setImgError(true)}
          />
        ) : (
          <span className="tc-card-avatar-fallback" aria-hidden="true">{tutor.name?.charAt(0) || '?'}</span>
        )}

        <div className="tc-card-identity">
          <div className="tc-card-title-row">
            <h3 title={tutor.name}>{tutor.name}</h3>
            <span className="tc-rating-badge" aria-label={`Đánh giá ${ratingText} sao`}>
              <Star size={12} fill="currentColor" aria-hidden="true" />
              {ratingText}
            </span>
          </div>
          <p className="tc-card-levels-line" title={levelsText}>
            {levelsText || 'Đa dạng cấp lớp'}
          </p>
        </div>
      </div>

      <div className="tc-card-subject-chips" aria-label="Môn dạy">
        {visibleSubjects.map((subject) => (
          <span className="tc-subject-chip" key={subject}>
            {subject}
          </span>
        ))}
        {extraSubjectsCount > 0 && (
          <span
            className="tc-subject-chip is-more"
            title={`Môn còn lại: ${subjects.slice(2).join(', ')}`}
          >
            +{extraSubjectsCount}
          </span>
        )}
      </div>

      <div className="tc-card-meta-list">
        <div className="tc-card-meta-item">
          <Briefcase size={15} aria-hidden="true" />
          <span>{Number(tutor.experienceYears || 0)} năm kinh nghiệm</span>
        </div>
        <div className="tc-card-meta-item">
          <MapPin size={15} aria-hidden="true" />
          <span title={locations.join(', ')}>{locationText}</span>
        </div>
      </div>

      <div className="tc-card-schedule" aria-label="Lịch rảnh">
        <CalendarDays size={15} color="#854D0E" aria-hidden="true" />
        {visibleSlots.length > 0 ? (
          <>
            {visibleSlots.map((slot, index) => (
              <span className="tc-schedule-chip" key={`${slot.day}-${slot.shift}-${index}`}>
                {slot.day} · {slot.shift}
              </span>
            ))}
            {extraSlots.length > 0 && (
              <span className="tc-schedule-chip is-more" title={extraSlotsTitle}>
                +{extraSlots.length}
              </span>
            )}
          </>
        ) : (
          <span className="tc-schedule-chip">Lịch linh hoạt</span>
        )}
      </div>

      <footer className="tc-card-footer">
        <div className="tc-card-fee-wrap">
          <strong className="tc-card-fee">
            {new Intl.NumberFormat('vi-VN').format(feeValue)} đ<small>/giờ</small>
          </strong>
          <span className="tc-card-mode">
            {tutor.mode === 'Cả hai' ? 'Online / Offline' : (tutor.mode || 'Online / Offline')}
          </span>
        </div>
        <Link
          className="tc-card-action"
          to={`/tutors/${tutor.id}`}
          aria-label={`Xem hồ sơ gia sư ${tutor.name}`}
        >
          Xem hồ sơ
        </Link>
      </footer>
    </article>
  );
}
