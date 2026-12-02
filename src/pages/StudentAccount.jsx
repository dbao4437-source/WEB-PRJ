import { useEffect, useMemo, useState } from 'react'
import { useBlocker } from 'react-router-dom'
import { changeMyPassword, getMyAccount, updateMyAccount, uploadMyAvatar } from '../api/userApi.js'
import ConfirmDialog from '../components/shared/ConfirmDialog.jsx'
import ImageUploader from '../components/shared/ImageUploader.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const emptyProfile = { name: '', avatar: '', birthDate: '', phone: '' }
const emptyPasswordForm = { currentPassword: '', newPassword: '', confirmPassword: '' }
const cleanPhone = value => String(value || '').replace(/[\s.\-()]/g, '')
const phonePattern = /^(?:0(?:3|5|7|8|9)\d{8}|\+84(?:3|5|7|8|9)\d{8})$/

function getTodayDateString() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function calculateAge(birthDateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDateStr || '')) return null
  const [year, month, day] = birthDateStr.split('-').map(Number)
  const parsed = new Date(year, month - 1, day)
  if (parsed.getFullYear() !== year || parsed.getMonth() !== month - 1 || parsed.getDate() !== day) {
    return null
  }
  const today = new Date()
  const todayDate = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  if (parsed > todayDate) return -1
  let age = todayDate.getFullYear() - year
  const monthDiff = todayDate.getMonth() - (month - 1)
  if (monthDiff < 0 || (monthDiff === 0 && todayDate.getDate() < day)) {
    age -= 1
  }
  return age
}

function validateProfile(form) {
  const errors = {}
  const trimmedName = form.name.trim()
  if (!trimmedName) {
    errors.name = 'Vui lòng nhập họ và tên.'
  } else if (trimmedName.length < 2 || trimmedName.length > 50) {
    errors.name = 'Họ và tên phải có từ 2 đến 50 ký tự.'
  }

  if (form.birthDate) {
    const age = calculateAge(form.birthDate)
    if (age === null) {
      errors.birthDate = 'Ngày sinh không hợp lệ.'
    } else if (age < 0) {
      errors.birthDate = 'Ngày sinh không được ở trong tương lai.'
    } else if (age < 5 || age > 100) {
      errors.birthDate = 'Tuổi hợp lệ phải từ 5 đến 100.'
    }
  }

  const normalizedPhone = cleanPhone(form.phone)
  if (!normalizedPhone) {
    errors.phone = 'Vui lòng nhập số điện thoại.'
  } else if (!phonePattern.test(normalizedPhone)) {
    errors.phone = 'Số điện thoại phải gồm 0xxxxxxxxx (10 số) hoặc +84xxxxxxxxx với đầu số 03, 05, 07, 08, 09.'
  }

  return errors
}

function validatePasswordForm(form) {
  const errors = {}
  if (!form.currentPassword) {
    errors.currentPassword = 'Vui lòng nhập mật khẩu hiện tại.'
  }
  if (!form.newPassword) {
    errors.newPassword = 'Vui lòng nhập mật khẩu mới.'
  } else if (form.newPassword.length < 6) {
    errors.newPassword = 'Mật khẩu mới phải có ít nhất 6 ký tự.'
  } else if (form.currentPassword && form.newPassword === form.currentPassword) {
    errors.newPassword = 'Mật khẩu mới không được trùng mật khẩu cũ.'
  }
  if (!form.confirmPassword) {
    errors.confirmPassword = 'Vui lòng nhập lại mật khẩu mới.'
  } else if (form.confirmPassword !== form.newPassword) {
    errors.confirmPassword = 'Mật khẩu nhập lại không khớp.'
  }
  return errors
}

export default function StudentAccount() {
  const { updateUser } = useAuth()
  const [account, setAccount] = useState(null)
  const [form, setForm] = useState(null)
  const [savedSnapshot, setSavedSnapshot] = useState('')
  const [loading, setLoading] = useState(true)
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileErrors, setProfileErrors] = useState({})
  const [profileStatus, setProfileStatus] = useState({ type: '', text: '' })

  const [passwordForm, setPasswordForm] = useState(emptyPasswordForm)
  const [passwordErrors, setPasswordErrors] = useState({})
  const [showPassword, setShowPassword] = useState({ current: false, next: false, confirm: false })
  const [savingPassword, setSavingPassword] = useState(false)
  const [passwordStatus, setPasswordStatus] = useState({ type: '', text: '' })

  const todayStr = useMemo(() => getTodayDateString(), [])

  useEffect(() => {
    let active = true
    getMyAccount()
      .then(data => {
        if (!active) return
        const nextForm = {
          ...emptyProfile,
          name: data.name || data.fullName || '',
          avatar: data.avatar || '',
          birthDate: data.birthDate || '',
          phone: data.phone || '',
        }
        setAccount(data)
        setForm(nextForm)
        setSavedSnapshot(JSON.stringify(nextForm))
      })
      .catch(error => {
        if (active) setProfileStatus({ type: 'error', text: error.message || 'Không tải được thông tin tài khoản.' })
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const dirty = useMemo(
    () => Boolean(form && savedSnapshot && JSON.stringify(form) !== savedSnapshot),
    [form, savedSnapshot],
  )

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty &&
      (currentLocation.pathname !== nextLocation.pathname ||
        currentLocation.search !== nextLocation.search ||
        currentLocation.hash !== nextLocation.hash),
  )

  useEffect(() => {
    if (!dirty) return
    const handleBeforeUnload = event => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [dirty])

  const computedAge = useMemo(() => {
    if (!form?.birthDate) return null
    const age = calculateAge(form.birthDate)
    return age !== null && age >= 0 ? age : null
  }, [form?.birthDate])

  const setField = (key, value) => {
    setForm(current => ({ ...current, [key]: value }))
    setProfileErrors(current => ({ ...current, [key]: '' }))
  }

  async function handleSaveProfile(event) {
    event.preventDefault()
    const foundErrors = validateProfile(form)
    setProfileErrors(foundErrors)
    if (Object.keys(foundErrors).length > 0) return

    setSavingProfile(true)
    setProfileStatus({ type: '', text: '' })
    try {
      const updated = await updateMyAccount({
        name: form.name.trim(),
        avatar: form.avatar,
        birthDate: form.birthDate,
        phone: cleanPhone(form.phone),
      })
      const nextForm = {
        name: updated.name || updated.fullName || '',
        avatar: updated.avatar || '',
        birthDate: updated.birthDate || '',
        phone: updated.phone || '',
      }
      setAccount(updated)
      setForm(nextForm)
      setSavedSnapshot(JSON.stringify(nextForm))
      updateUser({ name: nextForm.name, avatar: nextForm.avatar })
      setProfileStatus({ type: 'success', text: 'Đã lưu thông tin cá nhân thành công.' })
    } catch (error) {
      setProfileStatus({ type: 'error', text: error.message || 'Không lưu được thông tin cá nhân.' })
    } finally {
      setSavingProfile(false)
    }
  }

  const setPasswordField = (key, value) => {
    setPasswordForm(current => ({ ...current, [key]: value }))
    setPasswordErrors(current => ({ ...current, [key]: '' }))
  }

  async function handleChangePassword(event) {
    event.preventDefault()
    const foundErrors = validatePasswordForm(passwordForm)
    setPasswordErrors(foundErrors)
    if (Object.keys(foundErrors).length > 0) return

    setSavingPassword(true)
    setPasswordStatus({ type: '', text: '' })
    try {
      const result = await changeMyPassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      })
      setPasswordForm(emptyPasswordForm)
      setPasswordErrors({})
      setShowPassword({ current: false, next: false, confirm: false })
      setPasswordStatus({ type: 'success', text: result?.message || 'Đổi mật khẩu thành công.' })
    } catch (error) {
      setPasswordStatus({ type: 'error', text: error.message || 'Không thể đổi mật khẩu.' })
    } finally {
      setSavingPassword(false)
    }
  }

  if (loading) return <div className="tc-empty">Đang tải thông tin tài khoản…</div>
  if (!form || !account) {
    return (
      <section className="admin-panel">
        <h1>Không tải được tài khoản học viên</h1>
        <p className="role-message error">{profileStatus.text}</p>
      </section>
    )
  }

  return (
    <div className="student-account-page">
      <div className="student-banner">
        <span className="banner-tag">Khu vực học viên</span>
        <h1>Tài khoản của tôi</h1>
        <p>Quản lý thông tin cá nhân và mật khẩu đăng nhập của bạn.</p>
      </div>

      <form className="admin-panel account-editor" onSubmit={handleSaveProfile} noValidate>
        <h2>Thông tin cá nhân</h2>
        <div className="role-form-grid">
          <ImageUploader
            name={form.name}
            value={form.avatar}
            onChange={value => setField('avatar', value)}
            onUpload={uploadMyAvatar}
          />

          <label>
            Họ và tên
            <input
              value={form.name}
              onChange={event => setField('name', event.target.value)}
              placeholder="Nhập họ và tên (2–50 ký tự)"
              maxLength={50}
            />
            {profileErrors.name && <small className="field-error">{profileErrors.name}</small>}
          </label>

          <label>
            Ngày sinh
            <div className="birthdate-row">
              <input
                type="date"
                max={todayStr}
                value={form.birthDate}
                onChange={event => setField('birthDate', event.target.value)}
              />
              {computedAge !== null && <span className="age-badge">Tuổi: {computedAge}</span>}
            </div>
            {profileErrors.birthDate && <small className="field-error">{profileErrors.birthDate}</small>}
          </label>

          <label>
            Số điện thoại
            <input
              value={form.phone}
              onChange={event => setField('phone', cleanPhone(event.target.value))}
              placeholder="0987654321 hoặc +84987654321"
            />
            {profileErrors.phone && <small className="field-error">{profileErrors.phone}</small>}
          </label>

          <label className="login-email-readonly role-form-wide">
            Email đăng nhập
            <input type="email" value={account.email || account.loginEmail || ''} disabled readOnly />
            <small>Email đăng nhập do quản trị viên quản lý</small>
          </label>
        </div>

        {profileStatus.text && (
          <p className={`role-message ${profileStatus.type === 'error' ? 'error' : ''}`} role="status">
            {profileStatus.text}
          </p>
        )}

        <button className="btn-primary-custom account-save" disabled={savingProfile}>
          {savingProfile ? 'Đang lưu…' : 'Lưu thông tin'}
        </button>
      </form>

      <form className="admin-panel password-panel" onSubmit={handleChangePassword} noValidate>
        <h2>Đổi mật khẩu</h2>
        <div className="role-form-grid">
          <label className="role-form-wide">
            Mật khẩu hiện tại
            <div className="password-input-row">
              <input
                type={showPassword.current ? 'text' : 'password'}
                value={passwordForm.currentPassword}
                onChange={event => setPasswordField('currentPassword', event.target.value)}
                placeholder="Nhập mật khẩu hiện tại"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(current => ({ ...current, current: !current.current }))}
              >
                {showPassword.current ? 'Ẩn' : 'Hiện'}
              </button>
            </div>
            {passwordErrors.currentPassword && <small className="field-error">{passwordErrors.currentPassword}</small>}
          </label>

          <label>
            Mật khẩu mới
            <div className="password-input-row">
              <input
                type={showPassword.next ? 'text' : 'password'}
                value={passwordForm.newPassword}
                onChange={event => setPasswordField('newPassword', event.target.value)}
                placeholder="Tối thiểu 6 ký tự"
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(current => ({ ...current, next: !current.next }))}
              >
                {showPassword.next ? 'Ẩn' : 'Hiện'}
              </button>
            </div>
            {passwordErrors.newPassword && <small className="field-error">{passwordErrors.newPassword}</small>}
          </label>

          <label>
            Nhập lại mật khẩu mới
            <div className="password-input-row">
              <input
                type={showPassword.confirm ? 'text' : 'password'}
                value={passwordForm.confirmPassword}
                onChange={event => setPasswordField('confirmPassword', event.target.value)}
                placeholder="Nhập lại mật khẩu mới"
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(current => ({ ...current, confirm: !current.confirm }))}
              >
                {showPassword.confirm ? 'Ẩn' : 'Hiện'}
              </button>
            </div>
            {passwordErrors.confirmPassword && <small className="field-error">{passwordErrors.confirmPassword}</small>}
          </label>
        </div>

        {passwordStatus.text && (
          <p className={`role-message ${passwordStatus.type === 'error' ? 'error' : ''}`} role="status">
            {passwordStatus.text}
          </p>
        )}

        <button className="btn-outline-custom password-submit" disabled={savingPassword}>
          {savingPassword ? 'Đang cập nhật…' : 'Đổi mật khẩu'}
        </button>
      </form>

      {blocker.state === 'blocked' && (
        <ConfirmDialog
          title="Thay đổi chưa lưu"
          message="Bạn có thay đổi chưa lưu. Rời trang và bỏ thay đổi?"
          confirmText="Rời trang"
          onCancel={() => blocker.reset()}
          onConfirm={() => blocker.proceed()}
        />
      )}
    </div>
  )
}
