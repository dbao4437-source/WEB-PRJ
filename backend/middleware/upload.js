const multer = require('multer');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const directory = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(directory, { recursive: true });

const extensions = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
};

const storage = multer.diskStorage({
  destination: directory,
  filename: (_req, file, cb) => cb(null, `${randomUUID()}${extensions[file.mimetype]?.[0] || '.img'}`),
});

function fileFilter(_req, file, cb) {
  const allowed = extensions[file.mimetype];
  const extension = file.originalname.slice(file.originalname.lastIndexOf('.')).toLowerCase();
  if (!allowed || !allowed.includes(extension)) {
    const error = new Error('Chỉ nhận ảnh JPG, PNG hoặc WEBP.');
    error.status = 400;
    return cb(error);
  }
  return cb(null, true);
}

const uploadImage = multer({
  storage,
  fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 },
});

module.exports = { uploadImage };
