const Overview = require('../models/Overview');
const Tutor = require('../models/Tutor');

const initialOverview = {
  key: 'main',
  eyebrow: 'TRUNG TÂM GIA SƯ TUTORCENTER',
  headline: 'Học đúng cách.',
  headlineAccent: 'Vững bước tương lai.',
  description: 'TutorCenter kết nối học sinh với đội ngũ gia sư chất lượng cao, xây dựng lộ trình học tập cá nhân và đồng hành sát sao trên từng chặng đường.',
  partners: [
    { code: 'ĐHQGHN', name: 'Đại học Quốc gia Hà Nội', description: 'Đại học Quốc gia Hà Nội', logo: '/logos/vnu.png', order: 1 },
    { code: 'PTIT', name: 'Học viện Công nghệ Bưu chính Viễn thông', description: 'Học viện Công nghệ Bưu chính Viễn thông', logo: '/logos/ptit.svg', order: 2 },
    { code: 'BÁCH KHOA', name: 'Đại học Bách khoa Hà Nội', description: 'Đại học Bách khoa Hà Nội', logo: '/logos/hust.png', order: 3 },
    { code: 'HNUE', name: 'Đại học Sư phạm Hà Nội', description: 'Đại học Sư phạm Hà Nội', logo: '/logos/hnue.png', order: 4 },
  ],
  stats: [
    { value: '1:1', label: 'Học cùng gia sư' },
    { value: '04', label: 'Đối tác học thuật' },
    { value: '3 cấp', label: 'Lộ trình linh hoạt' },
  ],
};

exports.getOverview = async (_req, res) => {
  try {
    const overview = await Overview.findOneAndUpdate(
      { key: 'main' },
      { $setOnInsert: initialOverview },
      { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true }
    ).lean();

    const tutors = await Tutor.find().lean();
    const featuredTutors = tutors
      .sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0) || Number(b.reviewCount || 0) - Number(a.reviewCount || 0))
      .slice(0, 3)
      .map((tutor) => ({
        _id: tutor._id,
        name: tutor.fullName || tutor.name || 'Giảng viên TutorCenter',
        title: tutor.title || '',
        bio: tutor.bio || '',
        avatar: tutor.avatar || '',
        subjects: tutor.subjectsTaught?.length ? tutor.subjectsTaught : tutor.subjects || tutor.specialties || [],
        achievements: tutor.achievements || [],
        rating: Number(tutor.rating || 0),
      }));

    res.json({ success: true, data: { ...overview, featuredTutors } });
  } catch (error) {
    res.status(500).json({ message: 'Không thể tải dữ liệu tổng quan từ MongoDB', error: error.message });
  }
};
