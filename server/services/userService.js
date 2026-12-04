const User = require('../models/User');

async function findUserByEmail(email) {
  return User.findOne({ email: String(email || '').trim().toLowerCase() });
}

async function findUserById(id) {
  return User.findById(id);
}

function userDTO(user) {
  if (!user) return null;
  const linkedTutorId = user.role === 'tutor' ? String(user.tutorId || user.tutorProfileId || '') : null;
  return {
    id: String(user._id),
    _id: String(user._id),
    name: user.fullName,
    fullName: user.fullName,
    email: user.email,
    loginEmail: user.email,
    role: user.role,
    avatar: user.avatar || '',
    phone: user.phone || '',
    birthDate: user.birthDate || '',
    tutorId: linkedTutorId,
  };
}

async function isPhoneTaken(phone, excludeUserId) {
  if (!phone) return false;
  return Boolean(await User.exists({ phone, _id: { $ne: excludeUserId } }));
}

async function updateOwnProfile(userId, updates) {
  return User.findByIdAndUpdate(userId, { $set: updates }, { returnDocument: 'after', runValidators: true }).select('-password');
}

async function updateOwnPassword(userId, hashedPassword) {
  return User.findByIdAndUpdate(userId, { $set: { password: hashedPassword } });
}

async function listUsers() {
  const users = await User.find().select('-password').sort({ createdAt: -1 }).lean();
  return users.map(user => ({
    id: String(user._id),
    _id: String(user._id),
    name: user.fullName,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    avatar: user.avatar || '',
  }));
}

module.exports = {
  findUserByEmail,
  findUserById,
  userDTO,
  isPhoneTaken,
  updateOwnProfile,
  updateOwnPassword,
  listUsers,
};
