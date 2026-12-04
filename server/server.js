const path = require('node:path');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const tutorRoutes = require('./routes/tutorRoutes');
const adminTutorRoutes = require('./routes/adminTutorRoutes');
const userRoutes = require('./routes/userRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const overviewRoutes = require('./routes/overviewRoutes');
const { startReminderScheduler } = require('./services/reminderScheduler');

const app = express();
const allowedOrigins = process.env.CLIENT_ORIGIN?.split(',').map(value => value.trim()).filter(Boolean);
app.use(cors({ origin: allowedOrigins?.length ? allowedOrigins : true }));
app.use(express.json({ limit: '3mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/api/health', (_req, res) => {
  res.json({ success: true, database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' });
});
app.use('/api/auth', authRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/tutors', tutorRoutes);
app.use('/api/admin/tutors', adminTutorRoutes);
app.use('/api/users', userRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/overview', overviewRoutes);

app.get('/', (_req, res) => {
  res.send('Tutor Center API đang chạy');
});

app.use((error, _req, res, _next) => {
  console.error(error);
  if (error.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ message: 'Ảnh vượt quá giới hạn 2MB.' });
  if (error.status) return res.status(error.status).json({ message: error.message });
  if (error.name === 'ValidationError' || error.name === 'CastError') return res.status(400).json({ message: error.message });
  if (error.code === 11000) return res.status(409).json({ message: 'Giá trị đã tồn tại.' });
  return res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
});

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/tutor_center';

const User = require('./models/User');

mongoose.connect(MONGO_URI)
  .then(async () => {
    console.log('Đã kết nối MongoDB');
    await User.collection.dropIndex('loginEmail_1').catch(() => {});
    startReminderScheduler();
    app.listen(PORT, () => {
      console.log(`Server đang chạy tại http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error('Không thể kết nối MongoDB:', error.message);
    process.exit(1);
  });
