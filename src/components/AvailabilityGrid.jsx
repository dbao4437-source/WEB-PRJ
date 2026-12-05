import { DAYS, SHIFTS } from '../utils/schedule.js';

/**
 * @param {{
 *   busySlots?: Array<{ day: string, shift: string }>,
 *   bookedSlots?: Array<{ day: string, shift: string, studentName?: string, subject?: string, startTime?: string }>,
 *   onChange: (next: Array<{ day: string, shift: string }>) => void,
 *   className?: string,
 * }} props
 */
export default function AvailabilityGrid({ busySlots = [], bookedSlots = [], onChange, className = '' }) {
  const bookedFor = (day, shift) => bookedSlots.find((slot) => slot.day === day && slot.shift === shift);
  const isManualBusy = (day, shift) => busySlots.some((slot) => slot.day === day && slot.shift === shift);

  function toggle(day, shift) {
    if (bookedFor(day, shift)) return;
    onChange(
      isManualBusy(day, shift)
        ? busySlots.filter((slot) => slot.day !== day || slot.shift !== shift)
        : [...busySlots, { day, shift }],
    );
  }

  return (
    <div className={`schedule-grid-wrap ${className}`.trim()}>
      <table className="schedule-grid">
        <thead>
          <tr>
            <th>Ngày</th>
            {SHIFTS.map((shift) => <th key={shift}>{shift}</th>)}
          </tr>
        </thead>
        <tbody>
          {DAYS.map((day) => (
            <tr key={day}>
              <th>{day}</th>
              {SHIFTS.map((shift) => {
                const booked = bookedFor(day, shift);
                const manualBusy = !booked && isManualBusy(day, shift);
                const hasSchedule = Boolean(booked || manualBusy);
                return (
                  <td key={shift}>
                    <button
                      type="button"
                      disabled={Boolean(booked)}
                      aria-pressed={booked ? undefined : manualBusy}
                      aria-label={`${day} ${shift}: ${hasSchedule ? 'Có lịch' : 'Đang rảnh'}`}
                      title={
                        booked
                          ? `Đã có lịch dạy${booked.subject ? `: ${booked.subject}` : ''}${booked.studentName ? ` · ${booked.studentName}` : ''}${booked.startTime ? ` (${booked.startTime})` : ''}`
                          : manualBusy
                            ? 'Đã đánh dấu Có lịch — bấm để chuyển về trống (rảnh)'
                            : 'Đang rảnh — bấm để đánh dấu Có lịch'
                      }
                      className={`schedule-cell ${booked ? 'booked' : manualBusy ? 'selected' : ''}`}
                      onClick={() => toggle(day, shift)}
                    >
                      {hasSchedule ? 'Có lịch' : '—'}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
