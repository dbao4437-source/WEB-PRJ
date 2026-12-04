/**
 * Danh sách ảnh đại diện mặc định cho từng gia sư.
 *
 * Cách tự thay ảnh của bạn:
 * 1. Bỏ file ảnh vào thư mục: public/images/tutors/ (ví dụ: public/images/tutors/minh-anh.jpg)
 * 2. Đổi link tương ứng bên dưới thành: '/images/tutors/minh-anh.jpg'
 *    (hoặc dán trực tiếp link ảnh https://... bất kỳ)
 * 3. Lưu file lại — backend tự áp dụng ngay, không cần chạy lại seed.
 *    (Nếu gia sư tự tải ảnh lên từ máy trong trang Hồ sơ, ảnh tự tải sẽ luôn được ưu tiên.)
 */
const TUTOR_AVATARS = {
  'Nguyễn Minh Anh': 'https://i.pravatar.cc/240?img=47',
  'Trần Hoàng Nam': 'https://i.pravatar.cc/240?img=12',
  'Lê Thu Hà': 'https://i.pravatar.cc/240?img=44',
  'Phạm Quang Huy': 'https://i.pravatar.cc/240?img=60',
  'Võ Ngọc Mai': 'https://i.pravatar.cc/240?img=49',
  'Đặng Gia Bảo': 'https://i.pravatar.cc/240?img=11',
  'Bùi Khánh Linh': 'https://i.pravatar.cc/240?img=45',
  'Nguyễn Đức Long': 'https://i.pravatar.cc/240?img=13',
  'Phan Thùy Dương': 'https://i.pravatar.cc/240?img=48',
  'Lâm Nhật Vy': 'https://i.pravatar.cc/240?img=46',
  'Nguyễn Thảo My': 'https://i.pravatar.cc/240?img=25',
  'Trần Minh Quân': 'https://i.pravatar.cc/240?img=14',
  'Lê Ngọc Bích': 'https://i.pravatar.cc/240?img=26',
  'Phạm Đức Thành': 'https://i.pravatar.cc/240?img=15',
  'Vũ Hương Giang': 'https://i.pravatar.cc/240?img=28',
  'Đỗ Anh Tuấn': 'https://i.pravatar.cc/240?img=33',
  'Bùi Phương Linh': 'https://i.pravatar.cc/240?img=32',
  'Hoàng Quốc Việt': 'https://i.pravatar.cc/240?img=52',
  'Đặng Khánh An': 'https://i.pravatar.cc/240?img=36',
  'Ngô Hải Yến': 'https://i.pravatar.cc/240?img=38',
  'Trịnh Bảo Châu': 'https://i.pravatar.cc/240?img=41',
  'Lý Minh Trí': 'https://i.pravatar.cc/240?img=53',
  'Đinh Khánh Huyền': 'https://i.pravatar.cc/240?img=43',
  'Mai Trung Đức': 'https://i.pravatar.cc/240?img=59',
};

const isSamplePlaceholderAvatar = (url) => /^https?:\/\/i\.pravatar\.cc\//i.test(String(url || '').trim());

function resolveTutorAvatar(fullName, storedAvatar = '') {
  const cleanStored = String(storedAvatar || '').trim();
  if (cleanStored && !isSamplePlaceholderAvatar(cleanStored)) {
    return cleanStored;
  }
  const cleanName = String(fullName || '').trim();
  return TUTOR_AVATARS[cleanName] || cleanStored || '';
}

module.exports = {
  TUTOR_AVATARS,
  resolveTutorAvatar,
};
