const mongoose = require('mongoose');
const Tutor = require('../models/Tutor');

const formatTutor = (tutor) => {
  const data = typeof tutor.toObject === 'function' ? tutor.toObject() : tutor;
  return {
    _id: data._id,
    name: data.name || data.fullName,
    fullName: data.fullName || data.name || 'Giảng viên TutorCenter',
    subjectsTaught: data.subjectsTaught?.length ? data.subjectsTaught : data.subjects || data.specialties || data.expertise || [],
    subjects: data.subjects || data.subjectsTaught || data.specialties || data.expertise || [],
    title: data.title || '',
    bio: data.bio || '',
    avatar: data.avatar || '',
    rating: data.rating ?? 5,
    reviewCount: data.reviewCount || 0,
    achievements: data.achievements || [],
    teachingForm: data.teachingForm || data['teaching form'] || '',
    pricePerSession: Number(data.pricePerSession) > 0
      ? Number(data.pricePerSession)
      : Math.round(Number(data.pricePer25Min ?? data.price ?? 0) * 90 / 25),
    sessionsPerCourse: Number(data.sessionsPerCourse) || 0,
    pricePer25Min: data.pricePer25Min ?? data.price ?? 0,
    price: data.price ?? data.pricePer25Min ?? 0,
  };
};

exports.getTutors = async (req, res) => {
  try {
    const { keyword, subject } = req.query;
    const tutors = await Tutor.find().lean();
    const normalizedKeyword = String(keyword || '').trim().toLocaleLowerCase();
    const normalizedSubject = String(subject || '').trim().toLocaleLowerCase();

    const results = tutors
      .map(formatTutor)
      .filter((tutor) => {
        const nameMatches = !normalizedKeyword || tutor.fullName.toLocaleLowerCase().includes(normalizedKeyword);
        const tutorSubjects = Array.isArray(tutor.subjectsTaught) ? tutor.subjectsTaught : [tutor.subjectsTaught];
        const subjectMatches = !normalizedSubject || normalizedSubject === '__all__' || tutorSubjects.some((item) => String(item).toLocaleLowerCase().includes(normalizedSubject));
        return nameMatches && subjectMatches;
      })
      .sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0) || Number(b.reviewCount || 0) - Number(a.reviewCount || 0));

    res.json(results);
  } catch (error) {
    res.status(500).json({ message: 'Không thể lấy danh sách gia sư', error: error.message });
  }
};

exports.getTutorById = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Mã gia sư không hợp lệ' });
  }

  try {
    const tutor = await Tutor.findById(req.params.id).lean();
    if (!tutor) return res.status(404).json({ message: 'Không tìm thấy gia sư' });
    res.json({ success: true, data: formatTutor(tutor) });
  } catch (error) {
    res.status(500).json({ message: 'Không thể lấy thông tin gia sư', error: error.message });
  }
};

exports.createTutor = async (req, res) => {
  try {
    const { name, fullName, bio, subjects, subjectsTaught, title, achievements, avatar, rating, reviewCount, price, pricePerSession, sessionsPerCourse, pricePer25Min, teachingForm } = req.body;
    const tutor = await Tutor.create({
      name: name || fullName,
      bio,
      subjects,
      subjectsTaught,
      title,
      achievements,
      avatar,
      rating: rating ?? 5,
      reviewCount: reviewCount ?? 0,
      price,
      pricePerSession,
      sessionsPerCourse,
      pricePer25Min,
      teachingForm,
    });
    res.status(201).json({ message: 'Đã thêm gia sư', data: formatTutor(tutor) });
  } catch (error) {
    res.status(400).json({ message: 'Không thể tạo hồ sơ gia sư', error: error.message });
  }
};
