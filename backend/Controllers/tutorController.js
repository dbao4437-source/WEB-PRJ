const mongoose = require('mongoose');
const Tutor = require('../models/Tutor');
<<<<<<< HEAD
const User = require('../models/User');

const formatTutor = (tutor, owner) => {
  const data = typeof tutor.toObject === 'function' ? tutor.toObject() : tutor;
  const legacyRate = Number(data.pricePer25Min || owner?.pricePer25Min || data.price || 0);
  const pricePerSession = Number(data.pricePerSession || owner?.pricePerSession || 0);
=======

const formatTutor = (tutor) => {
  const data = typeof tutor.toObject === 'function' ? tutor.toObject() : tutor;
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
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
<<<<<<< HEAD
    pricePerSession: pricePerSession > 0 ? pricePerSession : Math.round(legacyRate * 90 / 25),
    sessionsPerCourse: Number(data.sessionsPerCourse || owner?.sessionsPerCourse || 0),
    pricePer25Min: data.pricePer25Min || owner?.pricePer25Min || data.price || 0,
=======
    pricePerSession: Number(data.pricePerSession) > 0
      ? Number(data.pricePerSession)
      : Math.round(Number(data.pricePer25Min ?? data.price ?? 0) * 90 / 25),
    sessionsPerCourse: Number(data.sessionsPerCourse) || 0,
    pricePer25Min: data.pricePer25Min ?? data.price ?? 0,
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
    price: data.price ?? data.pricePer25Min ?? 0,
  };
};

<<<<<<< HEAD
const getTutorOwners = async (tutors) => {
  const tutorIds = tutors.map((tutor) => tutor._id);
  const userIds = tutors
    .map((tutor) => tutor.userId)
    .filter((id) => mongoose.isValidObjectId(id));
  const owners = await User.find({
    $or: [
      { _id: { $in: userIds } },
      { tutorProfileId: { $in: tutorIds } },
    ],
  })
    .select('pricePerSession sessionsPerCourse pricePer25Min tutorProfileId')
    .lean();
  const ownersById = new Map(owners.map((owner) => [String(owner._id), owner]));
  const ownersByTutorId = new Map(
    owners.filter((owner) => owner.tutorProfileId)
      .map((owner) => [String(owner.tutorProfileId), owner]),
  );
  return new Map(tutors.map((tutor) => [
    String(tutor._id),
    ownersById.get(String(tutor.userId)) || ownersByTutorId.get(String(tutor._id)),
  ]));
};

=======
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
exports.getTutors = async (req, res) => {
  try {
    const { keyword, subject } = req.query;
    const tutors = await Tutor.find().lean();
<<<<<<< HEAD
    const tutorOwners = await getTutorOwners(tutors);
=======
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
    const normalizedKeyword = String(keyword || '').trim().toLocaleLowerCase();
    const normalizedSubject = String(subject || '').trim().toLocaleLowerCase();

    const results = tutors
<<<<<<< HEAD
      .map((tutor) => formatTutor(tutor, tutorOwners.get(String(tutor._id))))
=======
      .map(formatTutor)
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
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
<<<<<<< HEAD
    const tutorOwners = await getTutorOwners([tutor]);
    res.json({ success: true, data: formatTutor(tutor, tutorOwners.get(String(tutor._id))) });
=======
    res.json({ success: true, data: formatTutor(tutor) });
>>>>>>> 5e8aa018bc8bbe54dc3c98a7fa61a1ae45977d10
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
