const express = require('express');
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

app.use('/api/auth', authRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/tutors', tutorRoutes);
app.use('/api/overview', overviewRoutes);

app.get('/', (req, res) => {
  res.send('Tutor Center API đang chạy');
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
