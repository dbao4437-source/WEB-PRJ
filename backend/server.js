const express = require('express');
const path = require('node:path');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const tutorRoutes = require('./routes/tutorRoutes');
const overviewRoutes = require('./routes/overviewRoutes');
const { startReminderScheduler } = require('./services/reminderScheduler');

const app = express();
app.use(cors());
app.use(express.json({ limit: '3mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/uploads/class-materials', (_req, res) => res.status(404).end());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/auth', authRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/tutors', tutorRoutes);
app.use('/api/overview', overviewRoutes);

app.get('/', (req, res) => {
  res.send('NHB Education API đang chạy');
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
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/tutor_center';

mongoose.connect(MONGO_URI)
  .then(() => {
    console.log('Đã kết nối MongoDB');
    startReminderScheduler();
    app.listen(PORT, () => {
      console.log(`Server đang chạy tại http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error('Không thể kết nối MongoDB:', error.message);
    process.exit(1);
  });
