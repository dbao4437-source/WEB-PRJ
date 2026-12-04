const jwt = require('jsonwebtoken');
const User = require('../models/User');
const sessionSecret = require('../services/sessionSecret');

module.exports = async (req, res, next) => {
  const authorization = req.headers.authorization || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Vui lòng đăng nhập' });

  let decoded;
  try {
    decoded = jwt.verify(token, sessionSecret);
  } catch {
    return res.status(401).json({ message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn' });
  }

  try {
    const userId = decoded.id || decoded.sub;
    const user = await User.findById(userId).select('email role status fullName avatar tutorId tutorProfileId').lean();
    if (!user) return res.status(401).json({ message: 'Tài khoản không còn tồn tại' });
    if (user.status === 'blocked') return res.status(403).json({ message: 'Tài khoản đã bị tạm khóa' });
    req.user = {
      ...decoded,
      id: String(user._id),
      email: user.email,
      role: user.role,
      name: user.fullName,
      avatar: user.avatar || '',
      tutorId: user.role === 'tutor' ? String(user.tutorId || user.tutorProfileId || '') : null,
    };
    next();
  } catch (error) {
    next(error);
  }
};
