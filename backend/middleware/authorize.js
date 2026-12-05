module.exports = (...roles) => (req, res, next) => {
  if (req.user && roles.includes(req.user.role)) return next();
  return res.status(403).json({ message: 'Bạn không có quyền thực hiện thao tác này.' });
};
