const Overview = require('../models/Overview');
const Tutor = require('../models/Tutor');
const { resolveTutorAvatar } = require('../data/tutorAvatars');

const MAX_FEATURED_TUTORS = 24;

const initialOverview = {
  key: 'main',
  eyebrow: 'TRUNG TÂM GIA SƯ NHB EDUCATION',
  headline: 'Học đúng cách.',
  headlineAccent: 'Vững bước tương lai.',
  description: 'NHB Education kết nối học sinh với đội ngũ gia sư chất lượng cao, xây dựng lộ trình học tập cá nhân và đồng hành sát sao trên từng chặng đường.',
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
    const mappedTutors = tutors.map((tutor) => {
      const name = tutor.fullName || tutor.name || 'Giảng viên NHB Education';
      const subjectsList = tutor.subjectsTaught?.length
        ? tutor.subjectsTaught
        : tutor.subjects || tutor.specialties || [];
      const exp = Number(tutor.experienceYears);
      return {
        _id: tutor._id,
        name,
        avatar: resolveTutorAvatar(name, tutor.avatar),
        title: tutor.title || '',
        bio: tutor.bio || '',
        subjectsTaught: subjectsList,
        subjects: subjectsList,
        achievements: tutor.achievements || [],
        rating: Number(tutor.rating || 0),
        reviewCount: Number(tutor.reviewCount || 0),
        ...(Number.isFinite(exp) && exp > 0 ? { experienceYears: exp } : {}),
      };
    });
    const hasAvatar = (tutor) => typeof tutor.avatar === 'string' && tutor.avatar.trim().length > 0;
    const featuredTutors = mappedTutors
      .sort((a, b) => {
        const avatarDiff = Number(hasAvatar(b)) - Number(hasAvatar(a));
        if (avatarDiff !== 0) return avatarDiff;
        return (
          Number(b.rating || 0) - Number(a.rating || 0) ||
          Number(b.reviewCount || 0) - Number(a.reviewCount || 0)
        );
      })
      .slice(0, MAX_FEATURED_TUTORS);

    const normalizeBrandText = (value) =>
      String(value || '')
        .replace(/TUTORCENTER/g, 'NHB EDUCATION')
        .replace(/TutorCenter/gi, 'NHB Education');

    res.json({
      success: true,
      data: {
        ...overview,
        eyebrow: normalizeBrandText(overview?.eyebrow),
        description: normalizeBrandText(overview?.description),
        featuredTutors,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Không thể tải dữ liệu tổng quan từ MongoDB', error: error.message });
  }
};
