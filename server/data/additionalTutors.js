import { AREA_OPTIONS, LEVEL_OPTIONS, SUBJECT_OPTIONS } from '../../constants/options.js'

const additionalTutorData = [
  {
    id: 't11', name: 'Nguyễn Thảo My', subjects: ['Sinh học', 'Hóa học'], grades: [LEVEL_OPTIONS[2], LEVEL_OPTIONS[3]], area: AREA_OPTIONS[0], teachingFormat: 'Online', hourlyRate: 260000, rating: 4.8, experienceYears: 5,
    education: 'ĐH Khoa học Tự nhiên (HUS)', major: 'Sinh học', certificates: ['Chứng chỉ sư phạm'], bio: 'Giúp học sinh hệ thống kiến thức Sinh học bằng sơ đồ và câu hỏi ôn tập ngắn.',
    availability: [{ day: 'Thứ 2', shift: 'Tối' }, { day: 'Thứ 5', shift: 'Chiều' }], phone: '0988990011', contactEmail: 'thaomy.contact@tutorcenter.vn',
  },
  {
    id: 't12', name: 'Trần Minh Quân', subjects: ['Tin học', 'Toán'], grades: [LEVEL_OPTIONS[1], LEVEL_OPTIONS[2]], area: AREA_OPTIONS[5], teachingFormat: 'Cả hai', hourlyRate: 290000, rating: 4.9, experienceYears: 7,
    education: 'ĐH Bách khoa Hà Nội (HUST)', major: 'Khoa học máy tính', certificates: ['Chứng chỉ sư phạm'], bio: 'Dạy tư duy lập trình từ bài tập nhỏ và kết hợp kiến thức Toán phù hợp với từng lớp.',
    availability: [{ day: 'Thứ 3', shift: 'Tối' }, { day: 'Thứ 7', shift: 'Sáng' }], phone: '0988990012', contactEmail: 'minhquan.contact@tutorcenter.vn',
  },
  {
    id: 't13', name: 'Lê Ngọc Bích', subjects: ['Lịch sử', 'Địa lý'], grades: [LEVEL_OPTIONS[1], LEVEL_OPTIONS[2], LEVEL_OPTIONS[3]], area: AREA_OPTIONS[1], teachingFormat: 'Online', hourlyRate: 210000, rating: 4.7, experienceYears: 4,
    education: 'ĐH Sư phạm Hà Nội', major: 'Sư phạm Lịch sử', certificates: ['Giải HSG cấp tỉnh/quốc gia'], bio: 'Kết nối sự kiện lịch sử với bản đồ và dòng thời gian để học sinh ghi nhớ có hệ thống.',
    availability: [{ day: 'Thứ 4', shift: 'Chiều' }, { day: 'Chủ Nhật', shift: 'Sáng' }], phone: '0988990013', contactEmail: 'ngocbich.contact@tutorcenter.vn',
  },
  {
    id: 't14', name: 'Phạm Đức Thành', subjects: ['Tiếng Nhật'], grades: [LEVEL_OPTIONS[1], LEVEL_OPTIONS[2]], area: AREA_OPTIONS[3], teachingFormat: 'Offline', hourlyRate: 320000, rating: 5, experienceYears: 6,
    education: 'University of Tokyo', major: 'Ngôn ngữ Nhật', certificates: ['JLPT'], bio: 'Tập trung phát âm, từ vựng và ngữ pháp theo lộ trình phù hợp mục tiêu JLPT.',
    availability: [{ day: 'Thứ 2', shift: 'Chiều' }, { day: 'Thứ 6', shift: 'Tối' }], phone: '0988990014', contactEmail: 'ducthanh.contact@tutorcenter.vn',
  },
  {
    id: 't15', name: 'Vũ Hương Giang', subjects: ['Tiếng Hàn', 'Tiếng Trung'], grades: [LEVEL_OPTIONS[0], LEVEL_OPTIONS[1]], area: AREA_OPTIONS[4], teachingFormat: 'Online', hourlyRate: 300000, rating: 4.9, experienceYears: 5,
    education: 'Seoul National University', major: 'Ngôn ngữ học', certificates: ['HSK'], bio: 'Thiết kế bài học ngoại ngữ theo chủ đề giao tiếp, giúp học viên luyện đều nghe nói đọc viết.',
    availability: [{ day: 'Thứ 3', shift: 'Chiều' }, { day: 'Thứ 7', shift: 'Tối' }], phone: '0988990015', contactEmail: 'huonggiang.contact@tutorcenter.vn',
  },
  {
    id: 't16', name: 'Đỗ Anh Tuấn', subjects: ['Vật lý', 'Tin học'], grades: [LEVEL_OPTIONS[2], LEVEL_OPTIONS[3]], area: AREA_OPTIONS[6], teachingFormat: 'Cả hai', hourlyRate: 340000, rating: 4.8, experienceYears: 8,
    education: 'MIT', major: 'Kỹ thuật điện', certificates: ['TOEFL', 'Chứng chỉ sư phạm'], bio: 'Giải thích hiện tượng khoa học bằng mô hình và hướng dẫn cách phân tích đề thi từng bước.',
    availability: [{ day: 'Thứ 4', shift: 'Tối' }, { day: 'Thứ 6', shift: 'Chiều' }], phone: '0988990016', contactEmail: 'anhtuan.contact@tutorcenter.vn',
  },
  {
    id: 't17', name: 'Bùi Phương Linh', subjects: ['GDCD', 'Ngữ văn'], grades: [LEVEL_OPTIONS[1], LEVEL_OPTIONS[2]], area: AREA_OPTIONS[2], teachingFormat: 'Offline', hourlyRate: 230000, rating: 4.8, experienceYears: 5,
    education: 'ĐH Luật Hà Nội', major: 'Luật học', certificates: ['Chứng chỉ sư phạm'], bio: 'Khuyến khích học sinh thảo luận tình huống và luyện cách lập luận rõ ràng, có dẫn chứng.',
    availability: [{ day: 'Thứ 2', shift: 'Tối' }, { day: 'Thứ 5', shift: 'Tối' }], phone: '0988990017', contactEmail: 'phuonglinh.contact@tutorcenter.vn',
  },
  {
    id: 't18', name: 'Hoàng Quốc Việt', subjects: ['Địa lý', 'Toán'], grades: [LEVEL_OPTIONS[0], LEVEL_OPTIONS[1]], area: AREA_OPTIONS[7], teachingFormat: 'Online', hourlyRate: 190000, rating: 4.6, experienceYears: 3,
    education: 'ĐHQG Hà Nội (VNU)', major: 'Địa lý học', certificates: ['Giải HSG cấp tỉnh/quốc gia'], bio: 'Dạy theo ví dụ gần gũi, giúp học sinh nắm kiến thức nền và tự tin giải bài tập.',
    availability: [{ day: 'Thứ 3', shift: 'Sáng' }, { day: 'Thứ 7', shift: 'Chiều' }], phone: '0988990018', contactEmail: 'quocviet.contact@tutorcenter.vn',
  },
  {
    id: 't19', name: 'Đặng Khánh An', subjects: ['Tiếng Anh', 'Tiếng Nhật'], grades: [LEVEL_OPTIONS[1], LEVEL_OPTIONS[2], LEVEL_OPTIONS[3]], area: AREA_OPTIONS[8], teachingFormat: 'Cả hai', hourlyRate: 360000, rating: 5, experienceYears: 9,
    education: 'University of Melbourne', major: 'Ngôn ngữ Anh', certificates: ['IELTS', 'JLPT'], bio: 'Điều chỉnh nội dung theo mục tiêu học tập và dành thời gian phản hồi bài tập sau mỗi buổi.',
    availability: [{ day: 'Thứ 4', shift: 'Chiều' }, { day: 'Chủ Nhật', shift: 'Tối' }], phone: '0988990019', contactEmail: 'khanhan.contact@tutorcenter.vn',
  },
  {
    id: 't20', name: 'Ngô Hải Yến', subjects: ['Hóa học', 'Sinh học', 'Toán'], grades: [LEVEL_OPTIONS[2], LEVEL_OPTIONS[3]], area: AREA_OPTIONS[9], teachingFormat: 'Offline', hourlyRate: 330000, rating: 4.9, experienceYears: 7,
    education: 'ĐH Y Hà Nội', major: 'Y khoa', certificates: ['Chứng chỉ sư phạm'], bio: 'Ôn tập theo chuyên đề, xác định phần kiến thức còn yếu và xây dựng kế hoạch luyện tập cụ thể.',
    availability: [{ day: 'Thứ 5', shift: 'Chiều' }, { day: 'Thứ 7', shift: 'Tối' }], phone: '0988990020', contactEmail: 'haiyen.contact@tutorcenter.vn',
  },
  {
    id: 't21', name: 'Trịnh Bảo Châu', subjects: ['Tiếng Trung', 'Tiếng Anh'], grades: [LEVEL_OPTIONS[1], LEVEL_OPTIONS[2]], area: AREA_OPTIONS[10], teachingFormat: 'Online', hourlyRate: 280000, rating: 4.8, experienceYears: 5,
    education: 'ĐH Ngoại ngữ (ULIS)', major: 'Ngôn ngữ Trung Quốc', certificates: ['HSK', 'IELTS'], bio: 'Luyện phát âm chuẩn, ghi nhớ chữ Hán theo bộ thủ và rèn phản xạ giao tiếp thực tế.',
    availability: [{ day: 'Thứ 2', shift: 'Tối' }, { day: 'Thứ 5', shift: 'Chiều' }, { day: 'Chủ Nhật', shift: 'Sáng' }], phone: '0988990021', contactEmail: 'baochau.contact@tutorcenter.vn',
  },
  {
    id: 't22', name: 'Lý Minh Trí', subjects: ['Tiếng Hàn', 'Ngữ văn'], grades: [LEVEL_OPTIONS[2], LEVEL_OPTIONS[3]], area: AREA_OPTIONS[11], teachingFormat: 'Cả hai', hourlyRate: 310000, rating: 4.9, experienceYears: 6,
    education: 'Seoul National University', major: 'Ngôn ngữ và Văn học Hàn Quốc', certificates: ['Chứng chỉ sư phạm'], bio: 'Hướng dẫn lộ trình từ cơ bản đến nâng cao, chú trọng kỹ năng đọc hiểu và viết luận.',
    availability: [{ day: 'Thứ 3', shift: 'Tối' }, { day: 'Thứ 6', shift: 'Tối' }], phone: '0988990022', contactEmail: 'minhtri.contact@tutorcenter.vn',
  },
  {
    id: 't23', name: 'Đinh Khánh Huyền', subjects: ['Ngữ văn', 'Lịch sử'], grades: [LEVEL_OPTIONS[0], LEVEL_OPTIONS[1]], area: AREA_OPTIONS[16], teachingFormat: 'Offline', hourlyRate: 190000, rating: 4.6, experienceYears: 4,
    education: 'ĐH Sư phạm Hà Nội', major: 'Sư phạm Ngữ văn', certificates: ['Giải HSG cấp tỉnh/quốc gia'], bio: 'Giúp học sinh xây dựng dàn ý mạch lạc, mở rộng vốn từ và rèn thói quen đọc sách.',
    availability: [{ day: 'Thứ 4', shift: 'Chiều' }, { day: 'Thứ 7', shift: 'Sáng' }, { day: 'Chủ Nhật', shift: 'Chiều' }], phone: '0988990023', contactEmail: 'khanhhuyen.contact@tutorcenter.vn',
  },
  {
    id: 't24', name: 'Mai Trung Đức', subjects: ['Toán', 'Tin học'], grades: [LEVEL_OPTIONS[2], LEVEL_OPTIONS[3]], area: AREA_OPTIONS[17], teachingFormat: 'Cả hai', hourlyRate: 340000, rating: 5, experienceYears: 8,
    education: 'ĐH Bách khoa Hà Nội (HUST)', major: 'Khoa học máy tính', certificates: ['Giải HSG cấp tỉnh/quốc gia', 'Chứng chỉ sư phạm'], bio: 'Rèn tư duy logic, phân tích bài toán từ bản chất và luyện giải đề theo mức độ tăng dần.',
    availability: [{ day: 'Thứ 2', shift: 'Chiều' }, { day: 'Thứ 5', shift: 'Tối' }], phone: '0988990024', contactEmail: 'trungduc.contact@tutorcenter.vn',
  },
]

export const additionalTutorAccounts = additionalTutorData.map(({ id, phone }) => ({
  id,
  phone,
  loginEmail: `tutor.${id}@tutorcenter.vn`,
}))

export default additionalTutorData.map(tutor => ({
  ...tutor,
  avatar: '',
  areas: [tutor.area],
  stats: { studentsCount: 18, lessonsCount: 260, responseTime: '< 1 giờ' },
  achievements: ['Theo sát mục tiêu học tập của từng học viên', `${tutor.experienceYears} năm kinh nghiệm giảng dạy`],
  teachingStyle: tutor.bio,
  reviews: [],
}))
