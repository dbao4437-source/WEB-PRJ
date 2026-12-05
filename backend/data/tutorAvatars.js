/**
 * Danh sách ảnh đại diện mặc định cho từng gia sư:
 * - Gia sư 1–6: sử dụng ảnh cục bộ trong `public/images/tutors/tutors1.jpg` ... `tutors6.jpg`.
 * - Gia sư 7–24: sử dụng ảnh chân dung studio từ Pexels (cùng phong cách sáng, gọn gàng, đúng giới tính).
 *
 * Nếu muốn thay bất kỳ gia sư nào bằng ảnh cục bộ:
 * 1. Bỏ file ảnh vào `public/images/tutors/`.
 * 2. Đổi URL bên dưới sang `/images/tutors/<tên-file>` và khởi động lại backend.
 *    (Nếu gia sư tự tải ảnh lên từ máy trong trang Hồ sơ, ảnh tự tải sẽ luôn được ưu tiên.)
 */
const TUTOR_AVATARS = {
  'Nguyễn Minh Anh': '/images/tutors/tutors1.jpg',
  'Trần Hoàng Nam': '/images/tutors/tutors2.jpg',
  'Lê Thu Hà': '/images/tutors/tutors3.jpg',
  'Phạm Quang Huy': '/images/tutors/tutors4.jpg',
  'Võ Ngọc Mai': '/images/tutors/tutors5.jpg',
  'Đặng Gia Bảo': '/images/tutors/tutors6.jpg',
  'Bùi Khánh Linh': 'https://images.pexels.com/photos/28845478/pexels-photo-28845478.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Nguyễn Đức Long': 'https://images.pexels.com/photos/17472051/pexels-photo-17472051.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Phan Thùy Dương': 'https://images.pexels.com/photos/24389353/pexels-photo-24389353.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Lâm Nhật Vy': 'https://images.pexels.com/photos/25950418/pexels-photo-25950418.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Nguyễn Thảo My': 'https://images.pexels.com/photos/17236551/pexels-photo-17236551.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Trần Minh Quân': 'https://images.pexels.com/photos/8460300/pexels-photo-8460300.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Lê Ngọc Bích': 'https://images.pexels.com/photos/7626630/pexels-photo-7626630.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Phạm Đức Thành': 'https://images.pexels.com/photos/17049766/pexels-photo-17049766.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Vũ Hương Giang': 'https://images.pexels.com/photos/19270889/pexels-photo-19270889.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Đỗ Anh Tuấn': 'https://images.pexels.com/photos/26336877/pexels-photo-26336877.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Bùi Phương Linh': 'https://images.pexels.com/photos/35173752/pexels-photo-35173752.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Hoàng Quốc Việt': 'https://images.pexels.com/photos/40268639/pexels-photo-40268639.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Đặng Khánh An': 'https://images.pexels.com/photos/26728100/pexels-photo-26728100.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Ngô Hải Yến': 'https://images.pexels.com/photos/26953099/pexels-photo-26953099.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Trịnh Bảo Châu': 'https://images.pexels.com/photos/20428261/pexels-photo-20428261.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Lý Minh Trí': 'https://images.pexels.com/photos/17049771/pexels-photo-17049771.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Đinh Khánh Huyền': 'https://images.pexels.com/photos/8262596/pexels-photo-8262596.jpeg?auto=compress&cs=tinysrgb&w=400',
  'Mai Trung Đức': 'https://images.pexels.com/photos/16370545/pexels-photo-16370545.jpeg?auto=compress&cs=tinysrgb&w=400',
};

const isLegacyOnlineAvatar = (url) => /^https?:\/\/i\.pravatar\.cc\//i.test(String(url || '').trim());

function resolveTutorAvatar(fullName, storedAvatar = '') {
  const cleanStored = String(storedAvatar || '').trim();
  if (cleanStored && !isLegacyOnlineAvatar(cleanStored)) {
    return cleanStored;
  }
  const cleanName = String(fullName || '').trim();
  return TUTOR_AVATARS[cleanName] || '';
}

module.exports = {
  TUTOR_AVATARS,
  resolveTutorAvatar,
};
