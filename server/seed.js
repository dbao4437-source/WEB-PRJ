import 'dotenv/config'
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import User from './models/User.js'
import Tutor from './models/Tutor.js'
import sampleTutors from './data/tutors.js'
import additionalTutors, { additionalTutorAccounts } from './data/additionalTutors.js'
import { AREA_OPTIONS, LEVEL_OPTIONS, SUBJECT_OPTIONS } from '../constants/options.js'

const tutorsToSeed = [...sampleTutors, ...additionalTutors]
const passwords = {
  admin: process.env.SEED_ADMIN_PASSWORD || 'Admin123!',
  tutor: process.env.SEED_TUTOR_PASSWORD || 'Tutor123!',
  student: process.env.SEED_STUDENT_PASSWORD || 'Student123!',
}

const demoAccounts = [
  { id: 't1', loginEmail: 'minhanh.tutor@gmail.com', phone: '0987241630' },
  { id: 't2', loginEmail: 'hoangnam.ly@gmail.com', phone: '0912384715' },
  { id: 't3', loginEmail: 'thuha.english@gmail.com', phone: '0905612847' },
  { id: 't4', loginEmail: 'quanghuy.chem@tutorcenter.vn', phone: '0973428106' },
  { id: 't5', loginEmail: 'ngocmai.van@tutorcenter.vn', phone: '0934705218' },
  { id: 't6', loginEmail: 'giabao.math@tutorcenter.vn', phone: '0968173452' },
  { id: 't7', loginEmail: 'khanhlinh.english@tutorcenter.vn', phone: '0981560394' },
  { id: 't8', loginEmail: 'duclong.physics@tutorcenter.vn', phone: '0942816573' },
  { id: 't9', loginEmail: 'thuyduong.chem@tutorcenter.vn', phone: '0908237641' },
  { id: 't10', loginEmail: 'nhatvy.van@tutorcenter.vn', phone: '0977395824' },
  ...additionalTutorAccounts,
]

const validDays = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ Nhật']
const validShifts = ['Sáng', 'Chiều', 'Tối']
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const phonePattern = /^(?:0(?:3|5|7|8|9)\d{8}|\+84(?:3|5|7|8|9)\d{8})$/

function makeTutorValues(sample, accountInfo, userId = new mongoose.Types.ObjectId()) {
  return {
    userId,
    fullName: sample.name,
    avatar: sample.avatar || '',
    subjects: sample.subjects ?? [sample.subject].filter(Boolean),
    grades: sample.grades ?? sample.levels ?? [],
    areas: sample.areas ?? (sample.area ? [sample.area] : []),
    teachingFormat: sample.teachingFormat ?? sample.mode ?? 'Cả hai',
    hourlyRate: Number(sample.hourlyRate ?? sample.fee),
    rating: Number(sample.rating),
    experienceYears: Number(sample.experienceYears),
    bio: sample.bio || '',
    education: sample.education || '',
    major: sample.major || '',
    certificates: sample.certificates || [],
    phone: accountInfo?.phone || sample.phone || '',
    contactEmail: sample.contactEmail || accountInfo?.loginEmail || '',
    availability: sample.availability || [],
    teachingStyle: sample.teachingStyle || '',
    achievements: sample.achievements || [],
    stats: sample.stats || { studentsCount: 0, lessonsCount: 0, responseTime: 'Chưa cập nhật' },
    reviews: sample.reviews || [],
  }
}

function validateTutorSeedData() {
  const errors = []
  const addError = (name, field, message) => errors.push(`${name} — ${field}: ${message}`)
  const uniquePhones = new Map()
  const uniqueEmails = new Map()

  if (tutorsToSeed.length !== 24) {
    addError('Dữ liệu seed', 'số lượng', `cần đúng 24 gia sư, hiện có ${tutorsToSeed.length}.`)
  }

  for (const sample of tutorsToSeed) {
    const name = String(sample.name || `Gia sư ${sample.id || '(không có ID)'}`).trim()
    const accountInfo = demoAccounts.find(account => account.id === sample.id)
    if (!accountInfo) addError(name, 'tài khoản', 'không có tài khoản đăng nhập tương ứng.')

    const tutorValues = makeTutorValues(sample, accountInfo)
    const document = new Tutor(tutorValues)
    const mongooseError = document.validateSync()
    if (mongooseError) {
      for (const [field, error] of Object.entries(mongooseError.errors)) {
        addError(name, field, error.message)
      }
    }

    if (!tutorValues.subjects.length || tutorValues.subjects.some(subject => !SUBJECT_OPTIONS.includes(subject))) {
      addError(name, 'subjects', 'cần có môn hợp lệ trong constants/options.js.')
    }
    if (!tutorValues.grades.length || tutorValues.grades.some(grade => !LEVEL_OPTIONS.includes(grade))) {
      addError(name, 'grades', 'cần có ít nhất một cấp lớp hợp lệ trong constants/options.js.')
    }
    if (!tutorValues.areas.length || tutorValues.areas.some(area => !AREA_OPTIONS.includes(area))) {
      addError(name, 'areas', 'cần có khu vực hợp lệ trong constants/options.js.')
    }
    if (!Number.isFinite(tutorValues.hourlyRate) || tutorValues.hourlyRate <= 0) {
      addError(name, 'hourlyRate', 'học phí phải là số dương.')
    }
    if (!emailPattern.test(tutorValues.contactEmail)) {
      addError(name, 'contactEmail', 'email liên hệ không hợp lệ.')
    }
    if (!phonePattern.test(String(tutorValues.phone).replace(/[\s.\-()]/g, ''))) {
      addError(name, 'phone', 'số điện thoại không hợp lệ.')
    }
    if (!tutorValues.availability.length) {
      addError(name, 'availability', 'cần có ít nhất một khung giờ rảnh.')
    }
    for (const slot of tutorValues.availability) {
      if (!validDays.includes(slot.day)) addError(name, 'availability.day', `ngày “${slot.day}” không hợp lệ.`)
      if (!validShifts.includes(slot.shift)) addError(name, 'availability.shift', `ca “${slot.shift}” không hợp lệ.`)
    }

    const accountEmail = accountInfo?.loginEmail?.trim().toLowerCase()
    const phone = String(tutorValues.phone).replace(/[\s.\-()]/g, '')
    const contactEmail = tutorValues.contactEmail.trim().toLowerCase()
    const previousPhoneOwner = uniquePhones.get(phone)
    if (previousPhoneOwner) {
      addError(name, 'phone', `bị trùng với ${previousPhoneOwner}.`)
    } else if (phone) {
      uniquePhones.set(phone, name)
    }

    for (const [field, value] of [
      ['email đăng nhập', accountEmail],
      ['contactEmail', contactEmail],
    ]) {
      if (!value) continue
      const previousEmail = uniqueEmails.get(value)
      if (previousEmail) {
        addError(name, field, `bị trùng với ${previousEmail.field} của ${previousEmail.name}.`)
      } else {
        uniqueEmails.set(value, { name, field })
      }
    }
  }

  return errors
}

function printSafeFailure(error) {
  const message = String(error?.message || 'Lỗi không xác định khi seed.')
  const secrets = [process.env.MONGODB_URI, ...Object.values(passwords)].filter(Boolean)
  const safeMessage = secrets.reduce((text, secret) => text.replaceAll(secret, '[đã ẩn]'), message)
  console.error('Seed thất bại:', safeMessage)
}

async function seed() {
  const validationErrors = validateTutorSeedData()
  if (validationErrors.length) {
    console.error('Dữ liệu gia sư mẫu không hợp lệ. Chưa kết nối, xóa index hoặc ghi dữ liệu vào database:')
    for (const error of validationErrors) console.error(`- ${error}`)
    throw new Error(`Có ${validationErrors.length} lỗi trong dữ liệu mẫu.`)
  }
  console.log(`Kiểm tra trước seed đạt: ${tutorsToSeed.length} hồ sơ gia sư hợp lệ; database chưa bị thay đổi.`)
  if (process.argv.includes('--validate-only')) return

  if (!process.env.MONGODB_URI?.trim()) {
    throw new Error('Hãy điền MONGODB_URI trong server/.env trước khi chạy seed.')
  }

  await mongoose.connect(process.env.MONGODB_URI)

  // Chỉ gỡ index ghép cũ sau khi toàn bộ hồ sơ mẫu đã vượt qua kiểm tra.
  try {
    const existingIndexes = await Tutor.collection.indexes()
    const legacyParallelArrayIndex = existingIndexes.find(index =>
      index.key?.subjects === 1 && index.key?.grades === 1 && index.key?.areas === 1,
    )
    if (legacyParallelArrayIndex) {
      await Tutor.collection.dropIndex(legacyParallelArrayIndex.name)
      console.log(`Đã xóa index ghép cũ: ${legacyParallelArrayIndex.name}`)
    }
  } catch (error) {
    if (error.code !== 26 && error.codeName !== 'NamespaceNotFound') throw error
    console.log('Collection tutors chưa tồn tại; bỏ qua bước xóa index cũ.')
  }

  const adminPassword = await bcrypt.hash(passwords.admin, 10)
  await User.findOneAndUpdate(
    { loginEmail: 'admin@tutorcenter.vn' },
    { $set: { loginEmail: 'admin@tutorcenter.vn', password: adminPassword, role: 'admin', fullName: 'Quản trị viên', avatar: '', phone: '' } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  )

  const studentPassword = await bcrypt.hash(passwords.student, 10)
  await User.findOneAndUpdate(
    { loginEmail: 'student@tutorcenter.vn' },
    { $set: { loginEmail: 'student@tutorcenter.vn', password: studentPassword, role: 'student', fullName: 'Học viên mẫu', avatar: '', phone: '0988000000', birthDate: '2006-05-15', tutorId: null } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  )

  for (const sample of tutorsToSeed) {
    const accountInfo = demoAccounts.find(account => account.id === sample.id)
    const tutorValues = makeTutorValues(sample, accountInfo)
    const hashedPassword = await bcrypt.hash(passwords.tutor, 10)
    const user = await User.findOneAndUpdate(
      { loginEmail: accountInfo.loginEmail },
      { $set: { loginEmail: accountInfo.loginEmail, password: hashedPassword, role: 'tutor', fullName: sample.name, avatar: sample.avatar || '', phone: accountInfo.phone } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    )

    tutorValues.userId = user._id
    const tutor = await Tutor.findOneAndUpdate(
      { userId: user._id },
      { $set: tutorValues },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
    )
    if (String(user.tutorId || '') !== String(tutor._id)) {
      user.tutorId = tutor._id
      await user.save()
    }
  }

  console.log(`Đã nạp ${tutorsToSeed.length} gia sư mẫu cùng tài khoản admin và học viên.`)
  console.log('Mật khẩu seed lấy từ các biến SEED_* hoặc dùng giá trị local demo trong README.')
}

seed()
  .catch(error => {
    printSafeFailure(error)
    process.exitCode = 1
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect()
  })
