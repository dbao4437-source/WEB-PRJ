const jwt = require('jsonwebtoken');
const User = require('../models/User');

module.exports = async (req, res, next) => {
  const authorization = req.headers.authorization || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Vui lòng đăng nhập' });

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET || 'secretkey');
  } catch {
    return res.status(401).json({ message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn' });
  }

  try {
    const user = await User.findById(decoded.id).select('status').lean();
    if (!user) return res.status(401).json({ message: 'Tài khoản không còn tồn tại' });
    if (user.status === 'blocked') return res.status(403).json({ message: 'Tài khoản đã bị tạm khóa' });
    req.user = decoded;
    next();
  } catch (error) {
    next(error);
  }
};
