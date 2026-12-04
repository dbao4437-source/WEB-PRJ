require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Tutor = require('./models/Tutor');
const { resolveTutorAvatar } = require('./data/tutorAvatars');

const passwords = {
  admin: process.env.SEED_ADMIN_PASSWORD || 'Admin123!',
  tutor: process.env.SEED_TUTOR_PASSWORD || 'Tutor123!',
  student: process.env.SEED_STUDENT_PASSWORD || 'Student123!',
};

const baseDemoAccounts = [
  { id: 't1', email: 'minhanh.tutor@gmail.com', phone: '0987241630' },
  { id: 't2', email: 'hoangnam.ly@gmail.com', phone: '0912384715' },
  { id: 't3', email: 'thuha.english@gmail.com', phone: '0905612847' },
  { id: 't4', email: 'quanghuy.chem@tutorcenter.vn', phone: '0973428106' },
  { id: 't5', email: 'ngocmai.van@tutorcenter.vn', phone: '0934705218' },
  { id: 't6', email: 'giabao.math@tutorcenter.vn', phone: '0968173452' },
  { id: 't7', email: 'khanhlinh.english@tutorcenter.vn', phone: '0981560394' },
  { id: 't8', email: 'duclong.physics@tutorcenter.vn', phone: '0942816573' },
  { id: 't9', email: 'thuyduong.chem@tutorcenter.vn', phone: '0908237641' },
  { id: 't10', email: 'nhatvy.van@tutorcenter.vn', phone: '0977395824' },
];

function makeTutorValues(sample, accountInfo, userId) {
  const subjects = sample.subjects ?? [sample.subject].filter(Boolean);
  const hourlyRate = Number(sample.hourlyRate ?? sample.fee);
  const teachingFormat = sample.teachingFormat ?? sample.mode ?? 'Cả hai';
  return {
    userId,
    name: sample.name,
    fullName: sample.name,
    email: accountInfo.email,
    avatar: resolveTutorAvatar(sample.name, sample.avatar),
    subjects,
    subjectsTaught: subjects,
    grades: sample.grades ?? sample.levels ?? [],
    areas: sample.areas ?? (sample.area ? [sample.area] : []),
    teachingFormat,
    teachingForm: teachingFormat,
    hourlyRate,
    price: hourlyRate,
    rating: Number(sample.rating),
    experienceYears: Number(sample.experienceYears),
    bio: sample.bio || '',
    education: sample.education || '',
    major: sample.major || '',
    certificates: sample.certificates || [],
    phone: accountInfo.phone || sample.phone || '',
    contactEmail: sample.contactEmail || accountInfo.email || '',
    availability: sample.availability || [],
    teachingStyle: sample.teachingStyle || '',
    achievements: sample.achievements || [],
    stats: sample.stats || { studentsCount: 0, lessonsCount: 0, responseTime: 'Chưa cập nhật' },
    reviews: sample.reviews || [],
  };
}

async function cleanupLegacyUserIndexesAndEmails() {
  try {
    const indexes = await User.collection.indexes();
    for (const idx of indexes) {
      if (idx.name !== '_id_' && idx.key?.loginEmail) {
        await User.collection.dropIndex(idx.name);
        console.log(`Đã gỡ index cũ trên users: ${idx.name}`);
      }
    }
  } catch (error) {
    if (error.code !== 26 && error.codeName !== 'NamespaceNotFound') throw error;
  }

  // Đồng bộ các user cũ mới chỉ có loginEmail mà chưa có email
  const legacyUsers = await User.collection.find({
    $or: [{ email: { $exists: false } }, { email: null }, { email: '' }],
    loginEmail: { $type: 'string', $ne: '' },
  }).toArray().catch(() => []);

  for (const doc of legacyUsers) {
    const normalized = doc.loginEmail.trim().toLowerCase();
    const duplicate = await User.collection.findOne({ email: normalized, _id: { $ne: doc._id } });
    if (duplicate) {
      await User.collection.deleteOne({ _id: doc._id });
    } else {
      await User.collection.updateOne(
        { _id: doc._id },
        { $set: { email: normalized, loginEmail: normalized } },
      );
    }
  }
}

async function seed() {
  const [{ default: sampleTutors }, additionalMod] = await Promise.all([
    import('../server/data/tutors.js'),
    import('../server/data/additionalTutors.js'),
  ]);
  const additionalTutors = additionalMod.default;
  const additionalAccounts = additionalMod.additionalTutorAccounts.map(item => ({
    id: item.id,
    email: item.loginEmail,
    phone: item.phone,
  }));

  const tutorsToSeed = [...sampleTutors, ...additionalTutors];
  const demoAccounts = [...baseDemoAccounts, ...additionalAccounts];

  if (process.argv.includes('--validate-only')) {
    console.log(`Kiểm tra trước seed đạt: ${tutorsToSeed.length} hồ sơ gia sư hợp lệ.`);
    return;
  }

  const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!mongoUri?.trim()) {
    throw new Error('Hãy điền MONGO_URI trong backend/.env trước khi chạy seed.');
  }

  await mongoose.connect(mongoUri);
  await cleanupLegacyUserIndexesAndEmails();

  const adminPassword = await bcrypt.hash(passwords.admin, 10);
  await User.findOneAndUpdate(
    { $or: [{ email: 'admin@tutorcenter.vn' }, { loginEmail: 'admin@tutorcenter.vn' }] },
    {
      $set: {
        email: 'admin@tutorcenter.vn',
        loginEmail: 'admin@tutorcenter.vn',
        password: adminPassword,
        role: 'admin',
        fullName: 'Quản trị viên',
        avatar: '',
        phone: '',
        status: 'active',
      },
    },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
  );

  const studentPassword = await bcrypt.hash(passwords.student, 10);
  await User.findOneAndUpdate(
    { $or: [{ email: 'student@tutorcenter.vn' }, { loginEmail: 'student@tutorcenter.vn' }] },
    {
      $set: {
        email: 'student@tutorcenter.vn',
        loginEmail: 'student@tutorcenter.vn',
        password: studentPassword,
        role: 'student',
        fullName: 'Học viên mẫu',
        avatar: '',
        phone: '0988000000',
        birthDate: '2006-05-15',
        tutorId: null,
        tutorProfileId: null,
        status: 'active',
      },
    },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
  );

  for (const sample of tutorsToSeed) {
    const accountInfo = demoAccounts.find(account => account.id === sample.id);
    const hashedPassword = await bcrypt.hash(passwords.tutor, 10);
    const user = await User.findOneAndUpdate(
      { $or: [{ email: accountInfo.email }, { loginEmail: accountInfo.email }] },
      {
        $set: {
          email: accountInfo.email,
          loginEmail: accountInfo.email,
          password: hashedPassword,
          role: 'tutor',
          fullName: sample.name,
          avatar: resolveTutorAvatar(sample.name, sample.avatar),
          phone: accountInfo.phone,
          status: 'active',
        },
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    );

    const tutorValues = makeTutorValues(sample, accountInfo, user._id);
    const tutor = await Tutor.findOneAndUpdate(
      { userId: user._id },
      { $set: tutorValues },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    );
    if (String(user.tutorId || '') !== String(tutor._id) || String(user.tutorProfileId || '') !== String(tutor._id)) {
      user.tutorId = tutor._id;
      user.tutorProfileId = tutor._id;
      await user.save();
    }
  }

  console.log(`Đã nạp ${tutorsToSeed.length} gia sư mẫu cùng tài khoản admin và học viên vào backend thống nhất.`);
}

seed()
  .catch((error) => {
    console.error('Seed thất bại:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  });
