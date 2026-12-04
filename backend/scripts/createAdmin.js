const path = require('path');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const User = require('../models/User');

// The backend server commonly runs with backend/ as its working directory.
// Read that file first; load the root .env only for values not already set.
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

async function createOrPromoteAdmin() {
  const email = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const fullName = String(process.env.ADMIN_NAME || 'Quản trị viên').trim();
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/tutor_center';

  if (!email) throw new Error('Thiếu ADMIN_EMAIL trong file .env ở thư mục gốc.');

  await mongoose.connect(mongoUri);
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    existingUser.role = 'admin';
    if (password) {
      if (password.length < 8) throw new Error('ADMIN_PASSWORD cần có ít nhất 8 ký tự.');
      existingUser.password = await bcrypt.hash(password, 12);
    }
    await existingUser.save();
    console.log(`Đã cấp quyền quản trị cho tài khoản ${email}.`);
    if (!password) console.log('Mật khẩu hiện tại được giữ nguyên.');
    return;
  }

  if (!password || password.length < 8) {
    throw new Error('Tài khoản chưa tồn tại. Hãy đặt ADMIN_PASSWORD (ít nhất 8 ký tự) trong .env rồi chạy lại.');
  }

  await User.create({
    fullName,
    email,
    password: await bcrypt.hash(password, 12),
    role: 'admin',
    status: 'active',
  });
  console.log(`Đã tạo tài khoản quản trị ${email}.`);
}

createOrPromoteAdmin()
  .catch((error) => {
    console.error(`Không thể tạo tài khoản admin: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  });
