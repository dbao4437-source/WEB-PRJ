import { useState } from 'react';

/**
 * @param {{
 *   label: string,
 *   options?: string[],
 *   value?: string[],
 *   onChange: (value: string[]) => void,
 *   error?: string,
 *   min?: number,
 *   max?: number,
 *   allowCustom?: boolean,
 *   className?: string
 * }} props
 */
export default function MultiChipSelect({
  label,
  options = [],
  value = [],
  onChange,
  error = '',
  min = 0,
  max = Infinity,
  allowCustom = false,
  className = '',
}) {
  const [text, setText] = useState('');

  function toggle(option) {
    if (value.includes(option)) {
      onChange(value.filter((item) => item !== option));
    } else if (value.length < max) {
      onChange([...value, option]);
    }
  }

  function addCustom(event) {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    const item = text.trim();
    if (item && !value.includes(item) && value.length < max) {
      onChange([...value, item]);
    }
    setText('');
  }

  return (
    <div className={`shared-field ${className}`.trim()}>
      <span className="shared-label">{label}</span>
      <div className="chip-options" role="group" aria-label={label}>
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={value.includes(option)}
            className={`choice-chip ${value.includes(option) ? 'selected' : ''}`}
            onClick={() => toggle(option)}
          >
            {option}
          </button>
        ))}
        {allowCustom && value.filter((item) => !options.includes(item)).map((item) => (
          <button
            type="button"
            key={item}
            aria-label={`Xóa ${item}`}
            className="choice-chip selected custom-chip"
            onClick={() => onChange(value.filter((x) => x !== item))}
          >
            {item} <b aria-hidden="true">×</b>
          </button>
        ))}
      </div>
      {allowCustom && (
        <input
          className="shared-input custom-chip-input"
          aria-label={`Thêm ${label.toLowerCase()} khác`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={addCustom}
          placeholder="Nhập chứng chỉ khác rồi Enter"
        />
      )}
      <small className="shared-hint">
        {max < Infinity ? `Đã chọn ${value.length}/${max}. ` : ''}
        {min > 0 ? `Chọn ít nhất ${min}.` : allowCustom ? 'Bấm Enter để thêm chứng chỉ mới.' : ''}
      </small>
      {error && <small className="field-error" role="alert">{error}</small>}
    </div>
  );
}
