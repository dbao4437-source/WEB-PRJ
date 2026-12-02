import { Link } from 'react-router-dom'
import { LEVEL_LABELS } from '../../constants/options.js'
import { avatarUrl } from '../utils/avatarUrl.js'

function TagRow({ label, items, kind, formatItem = value => value }) {
  const visibleItems = items.slice(0, 2)
  const hiddenItems = items.slice(2)

  return (
    <div className={`tc-card-tag-row ${kind}`} aria-label={label}>
      {visibleItems.map(item => (
        <span className="tc-card-tag" key={item} title={formatItem(item)}>
          {formatItem(item)}
        </span>
      ))}
      {hiddenItems.length > 0 && (
        <span
          className="tc-card-tag tc-card-tag-more"
          title={`${label} còn lại: ${hiddenItems.map(formatItem).join(', ')}`}
        >
          +{hiddenItems.length}
        </span>
      )}
    </div>
  )
}

export default function TutorCard({ tutor }) {
  const subjects = tutor.subjects || []
  const levels = tutor.levels || []
  const availability = tutor.availability?.slice(0, 2)
    .map(slot => `${slot.day} · ${slot.shift}`)
    .join(' / ') || 'Lịch linh hoạt'
  const locations = tutor.areas || []

  return (
    <article className="tc-tutor-card">
      <div className="tc-card-heading">
        {tutor.avatar
          ? <img src={avatarUrl(tutor.avatar)} alt={tutor.name} />
          : <span className="tc-card-avatar-fallback">{tutor.name?.charAt(0) || '?'}</span>}
        <div className="tc-card-name">
          <h3>{tutor.name}</h3>
          <p>{subjects.join(' · ')}</p>
        </div>
      </div>

      <div className="tc-card-location-row">
        <span className="tc-rating-badge">★ {Number(tutor.rating).toFixed(1)}</span>
        <span className="tc-card-location">
          ⌖ {locations[0] || 'Hà Nội'}{locations.length > 1 ? ` +${locations.length - 1}` : ''}
        </span>
      </div>

      <div className="tc-card-summary">
        <span><b>Kinh nghiệm</b>{tutor.experienceYears} năm</span>
        <span><b>Lịch rảnh</b>{availability}</span>
      </div>

      <div className="tc-card-tags">
        <TagRow label="Môn dạy" items={subjects} kind="tc-card-subject-row" />
        <TagRow
          label="Cấp lớp"
          items={levels}
          kind="tc-card-level-row"
          formatItem={level => LEVEL_LABELS[level] || level}
        />
      </div>

      <footer className="tc-card-footer">
        <div>
          <strong>{new Intl.NumberFormat('vi-VN').format(tutor.fee)} đ<small>/giờ</small></strong>
          <span>{tutor.mode === 'Cả hai' ? 'Online / Offline' : tutor.mode}</span>
        </div>
        <Link className="tc-card-action" to={`/tutors/${tutor.id}`}>Xem hồ sơ</Link>
      </footer>
    </article>
  )
}
