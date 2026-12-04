const fs = require('node:fs/promises');
const path = require('node:path');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Tutor = require('../models/Tutor');
const BookingRequest = require('../models/Booking');
const { findUserById, isPhoneTaken, updateOwnPassword, updateOwnProfile, userDTO } = require('../services/userService');

const uploadsDir = path.join(__dirname, '..', 'uploads');
const phonePattern = /^(?:0(?:3|5|7|8|9)\d{8}|\+84(?:3|5|7|8|9)\d{8})$/;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const cleanPhone = value => String(value ?? '').replace(/[\s.\-()]/g, '');

function calculateAge(birthDateStr) {
  if (!datePattern.test(birthDateStr)) return null;
  const [year, month, day] = birthDateStr.split('-').map(Number);
  const parsed = new Date(year, month - 1, day);
  if (parsed.getFullYear() !== year || parsed.getMonth() !== month - 1 || parsed.getDate() !== day) {
    return null;
  }
  const today = new Date();
  const todayDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (parsed > todayDate) return -1;
  let age = todayDate.getFullYear() - year;
  const monthDiff = todayDate.getMonth() - (month - 1);
  if (monthDiff < 0 || (monthDiff === 0 && todayDate.getDate() < day)) {
    age -= 1;
  }
  return age;
}

async function removeOldUploadedAvatar(avatarPath) {
  if (typeof avatarPath !== 'string' || !avatarPath.startsWith('/uploads/')) return;
  const filename = path.basename(avatarPath);
  if (!filename || filename === '.' || filename === '..') return;
  const fullPath = path.join(uploadsDir, filename);
  await fs.unlink(fullPath).catch(() => {});
}

async function getMe(req, res, next) {
  try {
    const user = await findUserById(req.user.id);
    if (!user) return res.status(404).json({ message: 'Không tìm thấy tài khoản.' });
    return res.json(userDTO(user));
  } catch (error) {
    return next(error);
  }
}

async function updateMe(req, res, next) {
  try {
    const current = await findUserById(req.user.id);
    if (!current) return res.status(404).json({ message: 'Không tìm thấy tài khoản.' });

    const body = req.body || {};
    const errors = {};
    const updates = {};

    const rawName = body.name !== undefined ? body.name : body.fullName;
    if (rawName !== undefined) {
      const trimmedName = String(rawName).trim();
      if (trimmedName.length < 2 || trimmedName.length > 50) {
        errors.name = 'Họ và tên phải có từ 2 đến 50 ký tự.';
      } else {
        updates.fullName = trimmedName;
      }
    }

    if (body.birthDate !== undefined) {
      const rawBirthDate = String(body.birthDate || '').trim();
      if (rawBirthDate) {
        const age = calculateAge(rawBirthDate);
        if (age === null) errors.birthDate = 'Ngày sinh không hợp lệ.';
        else if (age < 0) errors.birthDate = 'Ngày sinh không được ở trong tương lai.';
        else if (age < 5 || age > 100) errors.birthDate = 'Tuổi hợp lệ phải từ 5 đến 100.';
        else updates.birthDate = rawBirthDate;
      } else {
        updates.birthDate = '';
      }
    }

    if (body.phone !== undefined) {
      const normalizedPhone = cleanPhone(body.phone);
      if (!normalizedPhone) {
        errors.phone = 'Vui lòng nhập số điện thoại.';
      } else if (!phonePattern.test(normalizedPhone)) {
        errors.phone = 'Số điện thoại không hợp lệ (dùng 0xxxxxxxxx hoặc +84xxxxxxxxx với đầu số 03/05/07/08/09).';
      } else {
        updates.phone = normalizedPhone;
      }
    }

    if (body.avatar !== undefined) {
      if (typeof body.avatar !== 'string') {
        errors.avatar = 'Đường dẫn ảnh đại diện không hợp lệ.';
      } else {
        const trimmedAvatar = body.avatar.trim();
        if (trimmedAvatar && !trimmedAvatar.startsWith('/uploads/') && !/^https?:\/\//i.test(trimmedAvatar)) {
          errors.avatar = 'Đường dẫn ảnh đại diện không hợp lệ.';
        } else {
          updates.avatar = trimmedAvatar;
        }
      }
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ message: Object.values(errors)[0], errors });
    }

    if (updates.phone && await isPhoneTaken(updates.phone, current._id)) {
      return res.status(409).json({ message: 'Số điện thoại đã được tài khoản khác sử dụng.' });
    }

    const previousAvatar = current.avatar || '';
    const updated = await updateOwnProfile(current._id, updates);
    if (updates.avatar !== undefined && previousAvatar && previousAvatar !== updates.avatar) {
      await removeOldUploadedAvatar(previousAvatar);
    }

    return res.json(userDTO(updated));
  } catch (error) {
    return next(error);
  }
}

async function changeMyPassword(req, res, next) {
  try {
    const currentPassword = req.body?.currentPassword;
    const newPassword = req.body?.newPassword;

    if (typeof currentPassword !== 'string' || !currentPassword) {
      return res.status(400).json({ message: 'Vui lòng nhập mật khẩu hiện tại.' });
    }
    if (typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({ message: 'Mật khẩu mới phải có ít nhất 6 ký tự.' });
    }

    const user = await findUserById(req.user.id);
    if (!user) return res.status(404).json({ message: 'Không tìm thấy tài khoản.' });

    const isCurrentValid = await bcrypt.compare(currentPassword, user.password);
    if (!isCurrentValid) {
      return res.status(400).json({ message: 'Mật khẩu hiện tại không đúng.' });
    }

    const isSameAsCurrent = await bcrypt.compare(newPassword, user.password);
    if (isSameAsCurrent) {
      return res.status(400).json({ message: 'Mật khẩu mới không được trùng mật khẩu cũ.' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await updateOwnPassword(user._id, hashedPassword);
    return res.json({ message: 'Đổi mật khẩu thành công.' });
  } catch (error) {
    return next(error);
  }
}

async function resetPassword(req, res, next) {
  try {
    const password = req.body?.password ?? req.body?.newPassword;
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ message: 'Mật khẩu mới phải có ít nhất 6 ký tự.' });
    }
    const user = await User.findById(req.params.userId);
    if (!user || user.role !== 'tutor') {
      return res.status(404).json({ message: 'Không tìm thấy tài khoản gia sư.' });
    }
    user.password = await bcrypt.hash(password, 10);
    await user.save();
    return res.json({ message: 'Đã đặt lại mật khẩu.' });
  } catch (error) {
    return next(error);
  }
}

async function usersList(_req, res, next) {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 }).lean();
    return res.json(users.map(user => ({
      id: String(user._id),
      _id: String(user._id),
      name: user.fullName,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      avatar: user.avatar || '',
    })));
  } catch (error) {
    return next(error);
  }
}

async function removeUser(req, res, next) {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ message: 'Không tìm thấy tài khoản.' });
    if (user.role === 'admin') {
      return res.status(403).json({ message: 'Không thể xóa tài khoản quản trị viên qua thao tác này.' });
    }
    const linkedTutorId = user.tutorId || user.tutorProfileId;
    await BookingRequest.deleteMany({ $or: [{ studentId: user._id }, ...(linkedTutorId ? [{ tutorId: linkedTutorId }] : [])] });
    if (linkedTutorId) await Tutor.findByIdAndDelete(linkedTutorId);
    await user.deleteOne();
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getMe,
  updateMe,
  changeMyPassword,
  resetPassword,
  usersList,
  removeUser,
};
