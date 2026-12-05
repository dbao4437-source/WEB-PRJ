import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import {
  Award,
  BadgeCheck,
  BookOpen,
  FileText,
  GraduationCap,
  MapPin,
  Save,
  Users,
} from 'lucide-react';
import {
  AREA_OPTIONS,
  CERTIFICATE_OPTIONS,
  LEVEL_OPTIONS,
  SUBJECT_OPTIONS,
} from '../../constants/options.js';
import { getMyTutorProfile, updateMyTutorProfile } from '../api/tutorApi.js';
import { avatarUrl } from '../utils/avatarUrl.js';
import ImageUploader from './shared/ImageUploader.jsx';
import MoneyInput from './shared/MoneyInput.jsx';
import MultiChipSelect from './shared/MultiChipSelect.jsx';
import SearchableSelect from './shared/SearchableSelect.jsx';
import './TutorProfileTab.css';

type TutorProfileFormState = {
  fullName: string;
  loginEmail: string;
  avatar: string;
  gender: string;
  birthYear: string;
  title: string;
  phone: string;
  contactEmail: string;
  region: string;
  city: string;
  areas: string[];
  subjects: string[];
  levels: string[];
  mode: string;
  experienceYears: string;
  hourlyRate: number;
  education: string;
  major: string;
  certificates: string[];
  bio: string;
};

type FormErrors = Partial<Record<keyof TutorProfileFormState, string>>;

export type MergedTutorProfile = {
  _id?: string;
  fullName: string;
  name?: string;
  email?: string;
  loginEmail?: string;
  avatar: string;
  gender: string;
  birthYear: number | null;
  title: string;
  phone: string;
  contactEmail: string;
  region: string;
  city: string;
  areas: string[];
  subjects: string[];
  subjectsTaught: string[];
  levels: string[];
  grades?: string[];
  mode: string;
  teachingFormat?: string;
  experienceYears: number;
  hourlyRate: number;
  fee?: number;
  education: string;
  major: string;
  certificates: string[];
  bio: string;
};

type TutorProfileTabProps = {
  onProfileUpdated?: (updated: MergedTutorProfile) => void;
  onDirtyChange?: (dirty: boolean) => void;
};

const regions = ['Miền Bắc', 'Miền Trung', 'Miền Nam'];
const maxTutorBirthYear = new Date().getFullYear() - 16;

const cleanPhone = (value: string) => value.replace(/[\s.\-()]/g, '');

const mapApiToForm = (data: MergedTutorProfile): TutorProfileFormState => ({
  fullName: data.fullName || data.name || '',
  loginEmail: data.loginEmail || data.email || '',
  avatar: data.avatar || '',
  gender: data.gender || '',
  birthYear: data.birthYear !== null && data.birthYear !== undefined ? String(data.birthYear) : '',
  title: data.title || '',
  phone: data.phone || '',
  contactEmail: data.contactEmail || '',
  region: data.region || '',
  city: data.city || '',
  areas: Array.isArray(data.areas) ? data.areas : [],
  subjects: Array.isArray(data.subjects) && data.subjects.length
    ? data.subjects
    : (Array.isArray(data.subjectsTaught) ? data.subjectsTaught : []),
  levels: Array.isArray(data.levels) && data.levels.length
    ? data.levels
    : (Array.isArray(data.grades) ? data.grades : []),
  mode: data.mode || data.teachingFormat || 'Cả hai',
  experienceYears: String(data.experienceYears ?? 0),
  hourlyRate: Number(data.hourlyRate ?? data.fee ?? 0) || 0,
  education: data.education || '',
  major: data.major || '',
  certificates: Array.isArray(data.certificates) ? data.certificates : [],
  bio: data.bio || '',
});

const validateForm = (form: TutorProfileFormState): FormErrors => {
  const errors: FormErrors = {};
  if (!form.fullName.trim()) errors.fullName = 'Vui lòng nhập họ tên.';
  if (!form.subjects.length || form.subjects.length > 5) errors.subjects = 'Chọn từ 1 đến 5 môn dạy.';
  if (!form.levels.length) errors.levels = 'Chọn ít nhất một cấp lớp.';
  if (!form.areas.length) errors.areas = 'Chọn ít nhất một khu vực dạy.';
  if (!['Online', 'Offline', 'Cả hai'].includes(form.mode)) errors.mode = 'Hình thức dạy không hợp lệ.';

  const exp = form.experienceYears.trim() === '' ? NaN : Number(form.experienceYears);
  if (!Number.isFinite(exp) || exp < 0) errors.experienceYears = 'Nhập số năm kinh nghiệm hợp lệ (>= 0).';

  if (form.birthYear.trim() !== '') {
    const year = Number(form.birthYear);
    if (!Number.isInteger(year) || year < 1940 || year > maxTutorBirthYear) {
      errors.birthYear = `Năm sinh hợp lệ từ 1940 đến ${maxTutorBirthYear}.`;
    }
  }

  if (!/^(?:0(?:3|5|7|8|9)\d{8}|\+84(?:3|5|7|8|9)\d{8})$/.test(cleanPhone(form.phone))) {
    errors.phone = 'Nhập số Việt Nam hợp lệ, ví dụ 0987654321 hoặc +84987654321.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactEmail.trim())) {
    errors.contactEmail = 'Email liên hệ không đúng định dạng.';
  }
  if (!form.education.trim()) errors.education = 'Vui lòng chọn hoặc nhập học vấn.';
  return errors;
};

export default function TutorProfileTab({ onProfileUpdated, onDirtyChange }: TutorProfileTabProps) {
  const [form, setForm] = useState<TutorProfileFormState | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState('');
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    getMyTutorProfile()
      .then((data: MergedTutorProfile) => {
        if (!active) return;
        const mapped = mapApiToForm(data);
        setForm(mapped);
        setSavedSnapshot(JSON.stringify(mapped));
        onProfileUpdated?.(data);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setLoadError(error instanceof Error ? error.message : 'Không thể tải hồ sơ gia sư.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retryCount]);

  const dirty = useMemo(
    () => Boolean(form && savedSnapshot && JSON.stringify(form) !== savedSnapshot),
    [form, savedSnapshot],
  );

  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);

  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [dirty]);

  const completion = useMemo(() => {
    if (!form) return { percent: 0, missing: [] as string[] };
    const checks: Array<[string, boolean]> = [
      ['Ảnh đại diện', Boolean(form.avatar.trim())],
      ['Họ và tên', Boolean(form.fullName.trim())],
      ['Giới tính', Boolean(form.gender.trim())],
      ['Năm sinh', Boolean(form.birthYear.trim())],
      ['Chức danh', Boolean(form.title.trim())],
      ['Số điện thoại', Boolean(form.phone.trim())],
      ['Email liên hệ', Boolean(form.contactEmail.trim())],
      ['Khu vực sinh sống', Boolean(form.region.trim() || form.city.trim())],
      ['Khu vực dạy', form.areas.length > 0],
      ['Môn dạy', form.subjects.length > 0],
      ['Cấp lớp', form.levels.length > 0],
      ['Hình thức dạy', Boolean(form.mode.trim())],
      ['Kinh nghiệm', form.experienceYears.trim() !== '' && Number(form.experienceYears) >= 0],
      ['Học vấn', Boolean(form.education.trim())],
      ['Chuyên ngành', Boolean(form.major.trim())],
      ['Giới thiệu', Boolean(form.bio.trim())],
    ];
    const done = checks.filter(([, ok]) => ok).length;
    const missing = checks.filter(([, ok]) => !ok).map(([label]) => label);
    return {
      percent: Math.round((done / checks.length) * 100),
      missing,
    };
  }, [form]);

  const updateField = <K extends keyof TutorProfileFormState>(key: K, value: TutorProfileFormState[K]) => {
    setForm((current) => (current ? { ...current, [key]: value } : current));
    setErrors((current) => (current[key] ? { ...current, [key]: undefined } : current));
    setSavedSuccess(false);
    setSubmitError('');
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form) return;
    const found = validateForm(form);
    setErrors(found);
    setSavedSuccess(false);
    setSubmitError('');
    if (Object.keys(found).length > 0) {
      setSubmitError('Vui lòng kiểm tra lại các trường đang báo đỏ.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        fullName: form.fullName.trim(),
        avatar: form.avatar,
        gender: form.gender,
        birthYear: form.birthYear.trim() ? Number(form.birthYear) : null,
        title: form.title.trim(),
        phone: cleanPhone(form.phone),
        contactEmail: form.contactEmail.trim(),
        region: form.region,
        city: form.city.trim(),
        areas: form.areas,
        subjects: form.subjects,
        grades: form.levels,
        teachingFormat: form.mode,
        experienceYears: Number(form.experienceYears) || 0,
        education: form.education.trim(),
        major: form.major.trim(),
        certificates: form.certificates,
        bio: form.bio.trim(),
      };
      const updated = (await updateMyTutorProfile(payload)) as MergedTutorProfile;
      const nextForm = mapApiToForm(updated);
      setForm(nextForm);
      setSavedSnapshot(JSON.stringify(nextForm));
      setSavedSuccess(true);
      onProfileUpdated?.(updated);
    } catch (error: unknown) {
      const err = error as Error & { errors?: FormErrors };
      if (err?.errors && typeof err.errors === 'object') {
        setErrors((prev) => ({ ...prev, ...err.errors }));
      }
      setSubmitError(err?.message || 'Không thể lưu hồ sơ gia sư.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="tutor-feedback" role="status">Đang tải hồ sơ gia sư...</div>;
  }

  if (loadError || !form) {
    return (
      <div className="tutor-feedback tutor-feedback-error" role="alert">
        <span>{loadError || 'Không thể tải hồ sơ gia sư.'}</span>
        <button type="button" className="tutor-outline-button" onClick={() => setRetryCount((c) => c + 1)}>
          Thử lại
        </button>
      </div>
    );
  }

  const initials = form.fullName
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .slice(-2)
    .join('')
    .toLocaleUpperCase() || 'T';

  return (
    <div className="tutor-profile-page tutor-profile-theme-blue">
      <section className="tutor-profile-summary">
        <div className="tutor-profile-cover">
          <span className="tutor-profile-kicker">HỒ SƠ GIA SƯ</span>
        </div>
        <div className="tutor-profile-summary-content">
          <div className="tutor-profile-avatar">
            {form.avatar ? (
              <img src={avatarUrl(form.avatar)} alt={`Ảnh đại diện ${form.fullName}`} />
            ) : (
              <span aria-hidden="true">{initials}</span>
            )}
          </div>
          <div className="tutor-profile-identity">
            <h1>{form.fullName || 'Tên gia sư'}</h1>
            <span className="tutor-profile-login">Tài khoản · {form.loginEmail || 'Chưa có email'}</span>
            {form.title && <span className="tutor-profile-title">{form.title}</span>}
          </div>
          <div className="tutor-profile-completion">
            <div className="tutor-profile-completion-head">
              <strong>{completion.percent}%</strong>
              <span>Hoàn thiện hồ sơ</span>
            </div>
            <div className="tutor-profile-completion-bar">
              <i style={{ width: `${completion.percent}%` }} />
            </div>
          </div>
        </div>
        {form.bio && <p className="tutor-profile-bio">{form.bio}</p>}
        {form.subjects.length > 0 && (
          <div className="tutor-profile-subjects">
            {form.subjects.map((subject) => (
              <span key={subject}>{subject}</span>
            ))}
          </div>
        )}
      </section>

      {completion.percent === 100 ? (
        <div className="tutor-profile-alert complete">
          <BadgeCheck size={18} aria-hidden="true" />
          <div>
            <strong>Hồ sơ đã đầy đủ (100%)</strong>
            <span>Thông tin hiển thị công khai và chuyên môn giảng dạy của bạn đã hoàn thiện.</span>
          </div>
        </div>
      ) : (
        <div className="tutor-profile-alert">
          <Award size={18} aria-hidden="true" />
          <div>
            <strong>Hồ sơ còn thiếu thông tin ({completion.missing.length} mục)</strong>
            <span>Còn thiếu: {completion.missing.join(', ')}.</span>
          </div>
        </div>
      )}

      {submitError && <p className="tutor-feedback tutor-feedback-error" role="alert">{submitError}</p>}
      {savedSuccess && <p className="tutor-feedback tutor-feedback-success" role="status">Đã lưu hồ sơ gia sư.</p>}

      <form onSubmit={handleSubmit} className="tutor-profile-form" noValidate>
        <section className="tutor-profile-section">
          <header>
            <span className="tutor-profile-section-icon"><Users size={17} aria-hidden="true" /></span>
            <div>
              <h2>Thông tin cá nhân</h2>
              <p>Thông tin liên hệ và nhận diện hiển thị với học viên.</p>
            </div>
          </header>
          <div className="tutor-profile-fields">
            <ImageUploader
              className="tutor-field-wide"
              name={form.fullName}
              value={form.avatar}
              onChange={(value: string) => updateField('avatar', value)}
              error={errors.avatar || ''}
            />
            <label>
              Họ và tên
              <input
                type="text"
                value={form.fullName}
                onChange={(event) => updateField('fullName', event.target.value)}
                required
              />
              {errors.fullName && <small className="field-error" role="alert">{errors.fullName}</small>}
            </label>
            <label>
              Tên đăng nhập / Email
              <input type="email" value={form.loginEmail} disabled />
            </label>
            <label>
              Giới tính
              <select value={form.gender} onChange={(event) => updateField('gender', event.target.value)}>
                <option value="">Chọn giới tính</option>
                <option value="Nam">Nam</option>
                <option value="Nữ">Nữ</option>
                <option value="Khác">Khác</option>
              </select>
              {errors.gender && <small className="field-error" role="alert">{errors.gender}</small>}
            </label>
            <label>
              Năm sinh
              <input
                type="number"
                min="1940"
                max={maxTutorBirthYear}
                value={form.birthYear}
                onChange={(event) => updateField('birthYear', event.target.value)}
                placeholder="Ví dụ: 2000"
              />
              {errors.birthYear && <small className="field-error" role="alert">{errors.birthYear}</small>}
            </label>
            <label className="tutor-field-wide">
              Chức danh
              <input
                type="text"
                value={form.title}
                onChange={(event) => updateField('title', event.target.value)}
                placeholder="Ví dụ: Gia sư Toán - Lý"
              />
            </label>
            <label>
              Số điện thoại
              <input
                type="tel"
                value={form.phone}
                onChange={(event) => updateField('phone', event.target.value.replace(/[.\-\s()]/g, ''))}
                placeholder="0987654321"
              />
              {errors.phone && <small className="field-error" role="alert">{errors.phone}</small>}
            </label>
            <label>
              Email liên hệ
              <input
                type="email"
                value={form.contactEmail}
                onChange={(event) => updateField('contactEmail', event.target.value)}
                placeholder="lienhe@example.com"
              />
              {errors.contactEmail && <small className="field-error" role="alert">{errors.contactEmail}</small>}
            </label>
          </div>
        </section>

        <section className="tutor-profile-section">
          <header>
            <span className="tutor-profile-section-icon"><MapPin size={17} aria-hidden="true" /></span>
            <div>
              <h2>Khu vực</h2>
              <p>Khu vực sinh sống và các quận/huyện bạn nhận dạy tại Hà Nội.</p>
            </div>
          </header>
          <div className="tutor-profile-fields">
            <fieldset className="tutor-region-field tutor-field-wide">
              <legend>Khu vực sinh sống</legend>
              <div>
                {regions.map((region) => (
                  <button
                    type="button"
                    key={region}
                    className={form.region === region ? 'selected' : ''}
                    onClick={() => updateField('region', region)}
                  >
                    {region}
                  </button>
                ))}
              </div>
            </fieldset>
            <label className="tutor-field-wide">
              Tỉnh / Thành phố
              <input
                type="text"
                value={form.city}
                onChange={(event) => updateField('city', event.target.value)}
                placeholder="Ví dụ: Hà Nội"
              />
            </label>
            <MultiChipSelect
              className="tutor-field-wide"
              label="Khu vực dạy"
              options={AREA_OPTIONS}
              value={form.areas}
              onChange={(value: string[]) => updateField('areas', value)}
              min={1}
              error={errors.areas || ''}
            />
          </div>
        </section>

        <section className="tutor-profile-section">
          <header>
            <span className="tutor-profile-section-icon"><BookOpen size={17} aria-hidden="true" /></span>
            <div>
              <h2>Giảng dạy</h2>
              <p>Môn học, cấp lớp, hình thức dạy và mức học phí công khai.</p>
            </div>
          </header>
          <div className="tutor-profile-fields">
            <MultiChipSelect
              className="tutor-field-wide"
              label="Môn dạy (chọn 1–5 môn)"
              options={SUBJECT_OPTIONS}
              value={form.subjects}
              onChange={(value: string[]) => updateField('subjects', value)}
              min={1}
              max={5}
              error={errors.subjects || ''}
            />
            <MultiChipSelect
              className="tutor-field-wide"
              label="Cấp lớp"
              options={LEVEL_OPTIONS}
              value={form.levels}
              onChange={(value: string[]) => updateField('levels', value)}
              min={1}
              error={errors.levels || ''}
            />
            <label>
              Hình thức dạy
              <select value={form.mode} onChange={(event) => updateField('mode', event.target.value)}>
                <option value="Cả hai">Cả hai</option>
                <option value="Online">Online</option>
                <option value="Offline">Offline</option>
              </select>
              {errors.mode && <small className="field-error" role="alert">{errors.mode}</small>}
            </label>
            <label>
              Số năm kinh nghiệm
              <input
                type="number"
                min="0"
                value={form.experienceYears}
                onChange={(event) => updateField('experienceYears', event.target.value)}
              />
              {errors.experienceYears && <small className="field-error" role="alert">{errors.experienceYears}</small>}
            </label>
            <MoneyInput className="tutor-field-wide" value={form.hourlyRate} disabled />
          </div>
        </section>

        <section className="tutor-profile-section">
          <header>
            <span className="tutor-profile-section-icon"><GraduationCap size={17} aria-hidden="true" /></span>
            <div>
              <h2>Học vấn &amp; chứng chỉ</h2>
              <p>Thông tin trường đào tạo, chuyên ngành và chứng chỉ hiển thị ở hồ sơ công khai.</p>
            </div>
          </header>
          <div className="tutor-profile-fields">
            <SearchableSelect
              value={form.education}
              onChange={(value: string) => updateField('education', value)}
              error={errors.education || ''}
            />
            <label>
              Chuyên ngành
              <input
                type="text"
                value={form.major}
                onChange={(event) => updateField('major', event.target.value)}
                placeholder="Ví dụ: Sư phạm Toán"
              />
            </label>
            <MultiChipSelect
              className="tutor-field-wide"
              label="Chứng chỉ"
              options={CERTIFICATE_OPTIONS}
              value={form.certificates}
              onChange={(value: string[]) => updateField('certificates', value)}
              allowCustom
            />
          </div>
        </section>

        <section className="tutor-profile-section">
          <header>
            <span className="tutor-profile-section-icon"><FileText size={17} aria-hidden="true" /></span>
            <div>
              <h2>Giới thiệu</h2>
              <p>Phương pháp giảng dạy, kinh nghiệm nổi bật dành cho học viên.</p>
            </div>
          </header>
          <div className="tutor-profile-fields">
            <label className="tutor-field-wide">
              Giới thiệu bản thân &amp; phương pháp dạy
              <textarea
                rows={4}
                value={form.bio}
                onChange={(event) => updateField('bio', event.target.value)}
                placeholder="Giới thiệu phong cách giảng dạy, đối tượng học viên phù hợp..."
              />
            </label>
          </div>
        </section>

        <div className="tutor-profile-submit-row">
          <button type="submit" className="tutor-save-profile" disabled={!dirty || saving}>
            <Save size={16} aria-hidden="true" />
            {saving ? 'Đang lưu...' : 'Lưu hồ sơ gia sư'}
          </button>
          <p className="account-password-note">Cần đổi mật khẩu? Vui lòng liên hệ quản trị viên.</p>
        </div>
      </form>
    </div>
  );
}
