import React, { useState, useEffect, useRef, useId } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarDays,
  ArrowUpRight,
  Search,
  BookOpen,
  User,
  Sparkles,
  CheckCircle2,
  Layers,
  GraduationCap,
  Save,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Clock3,
  Wallet,
  Download,
  FileText,
} from 'lucide-react';
import './StudentDashboard.css';
import './TutorDashboard.css';
import AppSidebar from './components/AppSidebar';
import StudentPayments from './features/enrollments/components/StudentPayments';
import { useParams, useSearchParams } from 'react-router-dom';
import TutorList from './pages/TutorList.jsx';
import TutorProfile from './pages/TutorProfile.jsx';
import { getTutor, getTutors } from './api/tutorApi.js';
import { avatarUrl } from './utils/avatarUrl.js';
import ThemeSwitch from './components/ThemeSwitch';

type ClassMaterial = {
  _id: string;
  name: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
};

type Enrollment = {
  _id: string;
  tutorName: string;
  subject: string;
  className: string;
  dayOfWeek?: number;
  daysOfWeek?: number[];
  startTime?: string;
  startDate?: string;
  endDate?: string;
  durationMinutes?: number;
  feePerSession?: number;
  totalSessions?: number;
  tuitionFee?: number;
  paymentStatus?: 'unpaid' | 'pending_confirmation' | 'paid';
  paymentSubmittedAt?: string | null;
  paidAt?: string | null;
  meetingLink?: string;
  curriculumLink?: string;
  attendanceStatus?: string;
  materials?: ClassMaterial[];
  status?: string;
};

const canAccessLessons = (enrollment: Enrollment) =>
  enrollment.status === 'active' && enrollment.paymentStatus === 'paid';
const enrollmentBadge = (item: Enrollment) =>
  canAccessLessons(item) ? 'active' : item.status === 'rejected' ? 'rejected' : 'pending';
const enrollmentLabel = (item: Enrollment) => {
  if (item.status === 'pending') return 'Chờ duyệt lớp';
  if (item.status === 'rejected') return 'Yêu cầu chưa được nhận';
  if (item.paymentStatus === 'pending_confirmation') return 'Chờ xác nhận học phí';
  return canAccessLessons(item) ? 'Đang học' : 'Chờ thanh toán học phí';
};

const namesForModal = ['Chủ Nhật','Thứ 2','Thứ 3','Thứ 4','Thứ 5','Thứ 6','Thứ 7'];
const getEnrollmentDaysLabel = (days?: number[], fallbackDay?: number) =>
  (days?.length ? days : [fallbackDay])
    .filter((day): day is number => Number.isInteger(day))
    .map((day) => namesForModal[day])
    .join(' & ');
const getLocalDateKey = (date: Date) => {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 10);
};
const countWeeklySessions = (startDate: string, endDate: string, dayOfWeek: number) => {
  if (!startDate || !endDate || startDate > endDate) return 0;
  const start = Date.parse(`${startDate}T00:00:00Z`);
  const end = Date.parse(`${endDate}T00:00:00Z`);
  const firstWeekday = new Date(start).getUTCDay();
  const offset = (dayOfWeek - firstWeekday + 7) % 7;
  const firstSession = start + offset * 86400000;
  return firstSession > end ? 0 : Math.floor((end - firstSession) / 604800000) + 1;
};
const countSessionsForDays = (start: string, end: string, days: number[]) =>
  days.reduce((total, day) => total + countWeeklySessions(start, end, day), 0);
const formatVnd = (amount: number) => `${Math.round(amount).toLocaleString('vi-VN')} ₫`;
const getShiftFromTime = (startTime: string): 'Sáng' | 'Chiều' | 'Tối' | '' => {
  const [hourText] = String(startTime || '').split(':');
  const hour = Number(hourText);
  if (!Number.isFinite(hour)) return '';
  if (hour < 12) return 'Sáng';
  if (hour < 18) return 'Chiều';
  return 'Tối';
};
const hasDateOverlap = (startA: string, endA: string, startB?: string, endB?: string) => {
  if (startA && endB && startA > endB) return false;
  if (startB && endA && startB > endA) return false;
  return true;
};
const isTutorSlotBusy = (
  tutor: any,
  dayNum: number,
  shift: string,
  startDate: string,
  endDate: string,
): boolean => {
  if (!tutor || !shift) return false;
  const dayName = namesForModal[dayNum];
  if (!dayName) return false;
  const manualBusy: Array<{ day: string; shift: string }> = Array.isArray(tutor.busySlots) ? tutor.busySlots : [];
  if (manualBusy.some((slot) => slot.day === dayName && slot.shift === shift)) return true;
  const booked: Array<{
    day: string;
    shift: string;
    startDate?: string;
    endDate?: string;
    ranges?: Array<{ startDate?: string; endDate?: string }>;
  }> = Array.isArray(tutor.bookedSlots) ? tutor.bookedSlots : [];
  const matchingBooked = booked.find((slot) => slot.day === dayName && slot.shift === shift);
  if (!matchingBooked) return false;
  const ranges = Array.isArray(matchingBooked.ranges) && matchingBooked.ranges.length
    ? matchingBooked.ranges
    : [{ startDate: matchingBooked.startDate, endDate: matchingBooked.endDate }];
  return ranges.some((range) => hasDateOverlap(startDate, endDate, range.startDate, range.endDate));
};

type BookingSelectOption<T extends string | number> = {
  label: string;
  value: T;
  disabled?: boolean;
};

function BookingSelect<T extends string | number>({
  label,
  value,
  options,
  onChange
}: {
  label: string;
  value: T;
  options: BookingSelectOption<T>[];
  onChange: (value: T) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const selectId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const selectedIndex = options.findIndex((option) => option.value === value);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) optionRefs.current[activeIndex]?.focus();
  }, [activeIndex, isOpen]);

  const openSelect = () => {
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    setIsOpen(true);
  };

  const moveFocus = (index: number) => {
    const nextIndex = Math.max(0, Math.min(options.length - 1, index));
    setActiveIndex(nextIndex);
    optionRefs.current[nextIndex]?.focus();
  };

  return (
    <div className="booking-field-select-wrap" ref={containerRef}>
      <button
        ref={triggerRef}
        type="button"
        className="booking-select-trigger"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={selectId}
        onClick={() => isOpen ? setIsOpen(false) : openSelect()}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            if (!isOpen) openSelect();
          }
        }}
      >
        <span>{options[selectedIndex]?.label ?? 'Chọn'}</span>
        <ChevronDown size={16} aria-hidden="true"/>
      </button>
      {isOpen && (
        <div className="booking-select-menu" id={selectId} role="listbox" aria-label={label}>
          {options.map((option, index) => (
            <button
              key={option.value}
              ref={(element) => { optionRefs.current[index] = element; }}
              type="button"
              role="option"
              disabled={Boolean(option.disabled)}
              aria-selected={option.value === value}
              aria-disabled={option.disabled || undefined}
              className={`booking-select-option${option.value === value ? ' selected' : ''}`}
              style={option.disabled ? { opacity: 0.55, cursor: 'not-allowed' } : undefined}
              onClick={() => {
                if (option.disabled) return;
                onChange(option.value);
                setIsOpen(false);
                triggerRef.current?.focus();
              }}
              onKeyDown={(event) => {
                if (event.key === 'ArrowDown') {
                  event.preventDefault();
                  moveFocus(index + 1);
                } else if (event.key === 'ArrowUp') {
                  event.preventDefault();
                  moveFocus(index - 1);
                } else if (event.key === 'Home') {
                  event.preventDefault();
                  moveFocus(0);
                } else if (event.key === 'End') {
                  event.preventDefault();
                  moveFocus(options.length - 1);
                } else if (event.key === 'Escape') {
                  event.preventDefault();
                  setIsOpen(false);
                  triggerRef.current?.focus();
                }
              }}
            >
              <span>{option.label}</span>
              {option.value === value && <CheckCircle2 size={16} aria-hidden="true"/>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function StudentDashboard() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [activeTab, setActiveTab] = useState(state?.studentTab === 'payments' ? 'payments' : 'overview');
  const { id: routeTutorId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const hasMountedRouteTutor = useRef(false);
  useEffect(() => {
    if (routeTutorId) {
      setActiveTab('tutors');
      return;
    }
    hasMountedRouteTutor.current = false;
    const tabFromUrl = searchParams.get('tab');
    if (tabFromUrl && ['overview', 'tutors', 'courses', 'payments', 'schedule', 'profile'].includes(tabFromUrl)) {
      setActiveTab(tabFromUrl);
    }
  }, [routeTutorId, searchParams]);
  useEffect(() => {
    if (routeTutorId) {
      if (activeTab === 'tutors') {
        hasMountedRouteTutor.current = true;
        return;
      }
      if (hasMountedRouteTutor.current) {
        navigate(activeTab === 'overview' ? '/' : `/?tab=${activeTab}`);
      }
      return;
    }
    if (activeTab === 'tutors' && searchParams.get('tab') !== 'tutors') {
      const next = new URLSearchParams(searchParams);
      next.set('tab', 'tutors');
      setSearchParams(next, { replace: true });
    } else if (activeTab !== 'tutors' && searchParams.get('tab') === 'tutors') {
      setSearchParams(activeTab === 'overview' ? {} : { tab: activeTab }, { replace: true });
    }
  }, [activeTab, routeTutorId, navigate, searchParams, setSearchParams]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [selectedLesson, setSelectedLesson] = useState<Enrollment | null>(null);
  const [selectedLessonDate, setSelectedLessonDate] = useState<Date | null>(null);
  const [downloadingMaterialId, setDownloadingMaterialId] = useState('');
  const [materialDownloadError, setMaterialDownloadError] = useState('');
  const [weekOffset, setWeekOffset] = useState(0);
  const [bookingTutor, setBookingTutor] = useState<any>(null);
  const [bookingDay, setBookingDay] = useState(1);
  const [bookingSecondDay, setBookingSecondDay] = useState(4);
  const [bookingTime, setBookingTime] = useState('18:00');
  const [bookingStartDate, setBookingStartDate] = useState(() => getLocalDateKey(new Date()));
  const [bookingEndDate, setBookingEndDate] = useState('');
  const [bookingSubject, setBookingSubject] = useState('');
  const [bookingMessage, setBookingMessage] = useState('');
  const [overviewData, setOverviewData] = useState<any>(null);
  const [overviewError, setOverviewError] = useState('');
  const [homeTutors, setHomeTutors] = useState<any[]>([]);
  const [homeTutorsLoaded, setHomeTutorsLoaded] = useState(false);
  const [homeTutorsError, setHomeTutorsError] = useState('');
  const [brokenFacultyImages, setBrokenFacultyImages] = useState<Record<string, boolean>>({});
  const facultyTrackRef = useRef<HTMLDivElement | null>(null);
  const facultyScrollTsRef = useRef(0);
  const facultyDragStartXRef = useRef<number | null>(null);
  const facultyDraggedRef = useRef(false);
  const [canPrevFaculty, setCanPrevFaculty] = useState(false);
  const [canNextFaculty, setCanNextFaculty] = useState(false);

  const scrollFacultyBy = (direction: -1 | 1) => {
    const track = facultyTrackRef.current;
    if (!track) return;
    const prefersReduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollBy({
      left: direction * (track.clientWidth + 18),
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  };

  useEffect(() => {
    const track = facultyTrackRef.current;
    if (!track) {
      setCanPrevFaculty(false);
      setCanNextFaculty(false);
      return;
    }

    let rafId = 0;
    const updateNavState = () => {
      rafId = 0;
      setCanPrevFaculty(track.scrollLeft > 4);
      setCanNextFaculty(track.scrollLeft + track.clientWidth < track.scrollWidth - 4);
    };
    const scheduleUpdate = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateNavState);
    };
    const handleScroll = () => {
      facultyScrollTsRef.current = Date.now();
      scheduleUpdate();
    };

    updateNavState();
    track.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    return () => {
      track.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', scheduleUpdate);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [homeTutors.length, activeTab]);

  useEffect(() => {
    let cancelled = false;
    setHomeTutorsError('');
    getTutors({ page: 1, limit: 24 })
      .then((result: any) => {
        if (cancelled) return;
        setHomeTutors(Array.isArray(result?.data) ? result.data : []);
        setHomeTutorsLoaded(true);
      })
      .catch(() => {
        if (cancelled) return;
        setHomeTutors([]);
        setHomeTutorsLoaded(true);
        setHomeTutorsError('Không thể tải danh sách gia sư.');
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('https://web-prj-2eg8.onrender.com/api/overview')
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error('Không thể tải trang tổng quan.');
        if (!cancelled) setOverviewData(result.data);
      })
      .catch(() => { if (!cancelled) setOverviewError('Không thể tải trang tổng quan. Vui lòng thử lại.'); });
    return () => { cancelled = true; };
  }, []);

  const saveEnrollment = async () => {
    if (!bookingTutor) return;
    const subject = bookingSubject.trim() || bookingTutor.subjectsTaught?.[0] || bookingTutor.subjects?.[0] || '';
    if (!subject) { setBookingMessage('Vui lòng nhập môn học.'); return; }
    if (!bookingStartDate || !bookingEndDate) {
      setBookingMessage('Vui lòng chọn ngày bắt đầu và ngày kết thúc.');
      return;
    }
    if (bookingScheduledSessionCount <= 0) {
      setBookingMessage('Khoảng thời gian đã chọn không có buổi học.');
      return;
    }
    if (bookingScheduledSessionCount > 500) {
      setBookingMessage('Khóa học không thể vượt quá 500 buổi.');
      return;
    }
    if (bookingFeePerSession <= 0) {
      setBookingMessage('Trung tâm chưa thiết lập học phí cho khóa này.');
      return;
    }
    try {
      const response = await fetch('https://web-prj-2eg8.onrender.com/api/auth/enrollments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify({
          tutorId: bookingTutor._id,
          subject,
          dayOfWeek: bookingDay,
          daysOfWeek: [bookingDay, bookingSecondDay],
          startTime: bookingTime,
          startDate: bookingStartDate,
          endDate: bookingEndDate,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Ho_Chi_Minh',
        })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Không thể đăng ký lớp');
      setEnrollments((items) => [...items, result.data]);
      setBookingTutor(null);
      setBookingMessage('Đã xếp lịch lớp học thành công.');
    } catch (error) {
      setBookingMessage(error instanceof Error ? error.message : 'Không thể gửi yêu cầu đăng ký.');
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;
    fetch('https://web-prj-2eg8.onrender.com/api/auth/profile', { headers: { Authorization: `Bearer ${token}` } })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Unable to load student profile');
        const user = result.data;
        setStudentInfo((current) => ({ ...current, name: user.fullName || '', email: user.email || '', phone: user.phone || '', gender: user.gender || '', birthYear: user.birthYear ? String(user.birthYear) : '', grade: user.grade || '', parentName: user.parentName || '', parentPhone: user.parentPhone || '' }));
        setEnrollments(Array.isArray(user.enrollments) ? user.enrollments : []);
      })
      .catch((error) => console.error('Unable to load student schedule:', error));
  }, []);

  useEffect(() => {
    if (activeTab !== 'courses' && activeTab !== 'payments' && activeTab !== 'schedule') return;
    let cancelled = false;
    const refreshStudentClasses = async () => {
      const token = localStorage.getItem('token');
      if (!token) return;
      try {
        const response = await fetch('https://web-prj-2eg8.onrender.com/api/auth/profile', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const result = await response.json();
        if (!response.ok || cancelled) return;
        if (Array.isArray(result.data?.enrollments)) {
          const updatedEnrollments = result.data.enrollments as Enrollment[];
          setEnrollments(updatedEnrollments);
          setSelectedLesson((current) => current
            ? updatedEnrollments.find((item) => item._id === current._id) || current
            : current);
        }
      } catch {
        // Keep the current class list if a background refresh temporarily fails.
      }
    };
    void refreshStudentClasses();
    const interval = window.setInterval(() => void refreshStudentClasses(), 20000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [activeTab]);

  const handleDownloadClassMaterial = async (enrollment: Enrollment, material: ClassMaterial) => {
    setDownloadingMaterialId(material._id);
    setMaterialDownloadError('');
    try {
      const response = await fetch(`https://web-prj-2eg8.onrender.com/api/auth/students/${localStorage.getItem('userId')}/enrollments/${enrollment._id}/materials/${material._id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message || 'Không thể tải tài liệu.');
      }
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = url;
      link.download = material.name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setMaterialDownloadError(error instanceof Error ? error.message : 'Không thể tải tài liệu.');
    } finally {
      setDownloadingMaterialId('');
    }
  };

  // State quản l danh sch gia sư từ MongoDB v bộ lọc
  const [tutors, setTutors] = useState<any[]>([]);
  const [tutorsLoading, setTutorsLoading] = useState(false);
  const [tutorsError, setTutorsError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('__all__');

  // State quản l form thng tin hồ sơ học vin/phụ huynh
  const [studentInfo, setStudentInfo] = useState({
    name: localStorage.getItem('userName') || '',
    email: localStorage.getItem('userEmail') || '',
    phone: '',
    gender: '',
    birthYear: '',
    grade: '',
    parentName: '',
    parentPhone: ''
  });;

  // GỌI API LƯU THNG TIN THẬT XUỐNG MONGODB
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const response = await fetch('https://web-prj-2eg8.onrender.com/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}` // Gửi km token xc thực của user
        },
        body: JSON.stringify({ fullName: studentInfo.name, phone: studentInfo.phone, gender: studentInfo.gender, birthYear: studentInfo.birthYear ? Number(studentInfo.birthYear) : null, grade: studentInfo.grade, parentName: studentInfo.parentName, parentPhone: studentInfo.parentPhone })
      });

      const result = await response.json();

      if (response.ok) {
        setStudentInfo((current) => ({ ...current, name: result.data.fullName || current.name, phone: result.data.phone || '', gender: result.data.gender || '', birthYear: result.data.birthYear ? String(result.data.birthYear) : '', grade: result.data.grade || '', parentName: result.data.parentName || '', parentPhone: result.data.parentPhone || '' }));
        localStorage.setItem('userName', result.data.fullName || '');
        alert('Đã lưu hồ sơ.');
      } else {
        alert(result.message || 'Không thể lưu hồ sơ.');
      }
    } catch (error) {
      console.error('Lỗi kết nối server:', error);
      alert('Không thể lưu hồ sơ. Vui lòng thử lại.');
    }
  };

  // Gọi API lấy dữ liệu gia sư từ MongoDB backend
  useEffect(() => {
    const controller = new AbortController();
    const loadTutors = async () => {
      setTutorsLoading(true);
      setTutorsError('');
      try {
        const query = new URLSearchParams({ keyword: searchTerm });
        if (selectedSubject !== '__all__') query.set('subject', selectedSubject);
        const response = await fetch(`https://web-prj-2eg8.onrender.com/api/auth/tutors?${query}`, { signal: controller.signal });
        const data = await response.json();
        if (!response.ok || !Array.isArray(data)) throw new Error('Không thể tải danh sách gia sư.');
        setTutors(data);
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        setTutors([]);
        setTutorsError('Không thể tải danh sách gia sư. Vui lòng thử lại.');
      } finally {
        if (!controller.signal.aborted) setTutorsLoading(false);
      }
    };
    loadTutors();
    return () => controller.abort();
  }, [searchTerm, selectedSubject]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    navigate('/login');
  };

  const visibleEnrollments = enrollments.filter((item) => item.status !== 'rejected');
  const activeEnrollments = visibleEnrollments.filter(canAccessLessons);
  const activeCourseCount = enrollments.filter(canAccessLessons).length;
  const waitingCourseCount = enrollments.filter(
    (item) => item.status === 'pending' || (item.status === 'active' && !canAccessLessons(item)),
  ).length;
  const registeredSubjects = Array.from(visibleEnrollments.reduce((subjects, item) => {
    const name = item.subject.trim().normalize('NFC');
    const key = name.toLocaleLowerCase('vi-VN');
    if (name && !subjects.has(key)) subjects.set(key, name);
    return subjects;
  }, new Map<string, string>()).values());
  const bookingDurationMinutes = 90;
  const bookingHourlyRate = Number(bookingTutor?.hourlyRate || bookingTutor?.fee || 0);
  const bookingFeePerSession = (() => {
    const explicitSession = Number(bookingTutor?.pricePerSession || 0);
    if (explicitSession > 0) return Math.round(explicitSession);
    if (bookingHourlyRate > 0) return Math.round((bookingHourlyRate * bookingDurationMinutes) / 60);
    const rate25 = Number(bookingTutor?.pricePer25Min || 0);
    if (rate25 > 0) return Math.round((rate25 * bookingDurationMinutes) / 25);
    const fallbackPrice = Number(bookingTutor?.price || 0);
    return fallbackPrice > 0 ? Math.round((fallbackPrice * bookingDurationMinutes) / 60) : 0;
  })();
  const bookingDays = [Number(bookingDay), Number(bookingSecondDay)];
  const bookingScheduledSessionCount = countSessionsForDays(bookingStartDate, bookingEndDate, bookingDays);
  const bookingCourseTotal = bookingFeePerSession * bookingScheduledSessionCount;
  const bookingShift = getShiftFromTime(bookingTime);
  const bookingBusyDays = bookingTutor
    ? bookingDays.filter((day) => isTutorSlotBusy(bookingTutor, day, bookingShift, bookingStartDate, bookingEndDate))
    : [];
  const bookingConflictWarning = bookingBusyDays.length > 0
    ? `Gia sư đã bận vào ${bookingBusyDays.map((day) => `${namesForModal[day]} (${bookingShift})`).join(', ')}. Vui lòng chọn lịch khác.`
    : '';

  const navigation = [
    { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
    { id: 'schedule', label: 'Lịch học', icon: CalendarDays },
    { id: 'tutors', label: 'Tìm gia sư', icon: Search },
    { id: 'courses', label: 'Lớp học', icon: BookOpen },
    { id: 'payments', label: 'Học phí', icon: Wallet },
    { id: 'profile', label: 'Tài khoản', icon: User },
  ];

  return (
    <div className="student-dashboard tutor-dashboard">
      <AppSidebar
        items={navigation.map(({ id, label, icon }) => ({
          id,
          label,
          icon,
          active: activeTab === id,
          onSelect: () => setActiveTab(id),
        }))}
        onBrandClick={() => setActiveTab('overview')}
        onLogout={handleLogout}
      />

      <div className="tutor-workspace">
        <header className="tutor-topbar">
          <div className="tutor-topbar-brand">
            <div className="tutor-brand-icon"><img src="/logos/logo.png" alt="NHB Education" className="tutor-brand-logo-img" /></div>
            <div><strong>NHB Education</strong><span>Không gian học viên</span></div>
          </div>
          <div className="tutor-topbar-user">
            <ThemeSwitch />
            <span>{studentInfo.name || 'Học viên / Phụ huynh'}</span>
            <div className="tutor-topbar-avatar"><User size={17}/></div>
          </div>
        </header>

      <main className="tutor-main student-main">

        {activeTab === 'schedule' && (() => {
          const monday = new Date(); monday.setHours(0,0,0,0); monday.setDate(monday.getDate()-((monday.getDay()+6)%7)+weekOffset*7);
          const days=Array.from({length:7},(_,i)=>{const d=new Date(monday);d.setDate(d.getDate()+i);return d;});
          const names=['Thứ 2','Thứ 3','Thứ 4','Thứ 5','Thứ 6','Thứ 7','Chủ Nhật'];
          const slots=['08:00','10:00','14:00','18:00','20:00'];
          const end=(t:string)=>{const [h,m]=t.split(':').map(Number);const d=new Date(2000,0,1,h,m+90);return d.toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit',hour12:false});};
          return <>
            <div className="student-banner"><span className="banner-tag"><CalendarDays size={13}/> Lộ trình học tập 1 kèm 1</span><h1>Lịch học của tôi</h1><p>Theo dõi các buổi học đã đăng ký của bạn.</p></div>
            <div className="student-toolbar"><div className="toolbar-left"><span>{'Tổng số lớp'}: {activeEnrollments.length}</span><button className="attendance-btn" onClick={()=>{const d=new Date();const lesson=activeEnrollments.find(x=>(x.daysOfWeek?.length?x.daysOfWeek:[x.dayOfWeek]).includes(d.getDay()));if(lesson)setSelectedLesson(lesson);}}><CheckCircle2 size={15}/> {'Xem buổi học hôm nay'}</button></div><div className="week-switch"><button className="week-btn" onClick={()=>setWeekOffset(x=>x-1)}>Tuần trước</button><button className={`week-btn ${weekOffset===0?'active':''}`} onClick={()=>setWeekOffset(0)}>Tuần này</button><button className="week-btn" onClick={()=>setWeekOffset(x=>x+1)}>Tuần sau</button></div></div>
            <div className="schedule-table-wrapper"><div className="schedule-header-row"><div>Khung giờ</div>{days.map((d,i)=><div key={i}>{names[i]}<span>{d.toLocaleDateString('vi-VN',{day:'2-digit',month:'2-digit'})}</span></div>)}</div>
              {slots.map(t=><div key={t} className="schedule-slot-row"><div className="slot-time">{t} - {end(t)}</div>{days.map((d,i)=>{const lesson=activeEnrollments.find(x=>(x.daysOfWeek?.length?x.daysOfWeek:[x.dayOfWeek]).includes(d.getDay())&&x.startTime===t&&(!x.startDate||getLocalDateKey(d)>=x.startDate)&&(!x.endDate||getLocalDateKey(d)<=x.endDate));return <div key={i}>{lesson?<button className={`lesson-card-${lesson.attendanceStatus==='attended'?'mint':'blue'}`} onClick={()=>{setSelectedLessonDate(d);setSelectedLesson(lesson);}} style={{width:'calc(100% - 8px)',cursor:'pointer'}}><b>{lesson.subject}</b><br/>GV. {lesson.tutorName}</button>:<span>?</span>}</div>;})}</div>)}
              {activeEnrollments.length===0&&visibleEnrollments.length>0&&<p style={{padding:20,color:'#854D0E'}}>Lịch sẽ hiển thị sau khi lớp được duyệt và trung tâm xác nhận học phí.</p>}
              {activeEnrollments.length===0&&visibleEnrollments.length===0&&<p style={{padding:20,color:'#854D0E'}}>Bạn chưa có lớp học. Lịch sẽ hiển thị sau khi các lớp được thêm và xác nhận.</p>}
              {activeEnrollments.length>0&&activeEnrollments.every(x=>x.dayOfWeek===undefined||!x.startTime)&&<p style={{padding:20,color:'#854D0E'}}>Các lớp hiện tại chưa có ngày, giờ học. Bấm vào lớp trong danh sách khóa học để xem thông tin.</p>}
            </div>
          </>;
        })()}
        {activeTab === 'overview' && (
          <section className="overview-page">
            <section className="overview-hero">
              <div className="overview-hero-copy">
                <span className="overview-eyebrow">
                  <Sparkles size={14} />{' '}
                  {String(overviewData?.eyebrow || 'TRUNG TÂM GIA SƯ NHB EDUCATION')
                    .replace(/TUTORCENTER/g, 'NHB EDUCATION')
                    .replace(/TutorCenter/gi, 'NHB Education')}
                </span>
                <h1>Tìm gia sư, đặt lịch học</h1>
                {overviewError && <p role="alert">{overviewError}</p>}
                <div className="overview-hero-actions"><button className="overview-primary-button" onClick={() => setActiveTab('tutors')}>Khám phá gia sư</button><a className="overview-text-link" href="#overview-partners">Tìm hiểu trung tâm</a></div>
                <div className="overview-hero-stats">{(overviewData?.stats || []).map((stat:any)=><div key={stat.label}><strong>{stat.value}</strong><span>{stat.label}</span></div>)}</div>
              </div>
              <div className="overview-hero-art" aria-hidden="true"><div className="overview-orbit overview-orbit-one"/><div className="overview-orbit overview-orbit-two"/><div className="overview-book-card"><BookOpen size={54}/></div><div className="overview-floating-cap"><GraduationCap size={23}/></div><div className="overview-floating-star"><Sparkles size={18}/></div></div>
            </section>
            <section id="overview-partners"><div className="overview-section-heading overview-partner-heading"><h2>Các trường đối tác</h2></div>
              <div className="overview-partner-grid">{(overviewData?.partners || []).slice().sort((a:any,b:any)=>a.order-b.order).map((partner:any)=><article className="overview-partner-card" key={partner.code}><img className="overview-partner-logo" src={partner.logo} alt={`Logo ${partner.name}`}/><div><strong>{partner.code}</strong><span>{partner.description}</span></div></article>)}</div>
            </section>
            <section>
              <div className="overview-section-heading">
                <h2>Đội ngũ gia sư</h2>
                <Link className="overview-view-all" to="/tutors">Xem tất cả gia sư</Link>
              </div>
              {(() => {
                if (homeTutorsError) {
                  return <p className="overview-faculty-empty" role="alert">{homeTutorsError}</p>;
                }
                if (homeTutorsLoaded && homeTutors.length === 0) {
                  return <p className="overview-faculty-empty">Chưa có gia sư để hiển thị.</p>;
                }
                if (homeTutors.length === 0) return null;
                const isCentered = homeTutors.length < 4;
                return (
                  <div className="overview-faculty-slider">
                    <button
                      type="button"
                      className={`overview-faculty-nav overview-faculty-nav-prev${canPrevFaculty ? '' : ' is-hidden'}`}
                      aria-label="Xem gia sư trước"
                      aria-hidden={!canPrevFaculty}
                      tabIndex={canPrevFaculty ? 0 : -1}
                      onClick={() => scrollFacultyBy(-1)}
                    >
                      <ChevronLeft size={20} />
                    </button>
                    <div
                      ref={facultyTrackRef}
                      className={`overview-faculty-track${isCentered ? ' is-centered' : ''}`}
                      tabIndex={0}
                      aria-label="Danh sách gia sư tiêu biểu"
                      onPointerDown={(e) => {
                        facultyDragStartXRef.current = e.clientX;
                        facultyDraggedRef.current = false;
                      }}
                      onPointerMove={(e) => {
                        if (facultyDragStartXRef.current !== null && Math.abs(e.clientX - facultyDragStartXRef.current) > 8) {
                          facultyDraggedRef.current = true;
                        }
                      }}
                      onPointerUp={() => {
                        facultyDragStartXRef.current = null;
                      }}
                      onPointerCancel={() => {
                        facultyDragStartXRef.current = null;
                        facultyDraggedRef.current = false;
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'ArrowLeft') {
                          e.preventDefault();
                          scrollFacultyBy(-1);
                        } else if (e.key === 'ArrowRight') {
                          e.preventDefault();
                          scrollFacultyBy(1);
                        }
                      }}
                    >
                      {homeTutors.map((lecturer: any) => {
                        const tutorId = String(lecturer.id || lecturer._id || '');
                        const displayName = (lecturer.name || lecturer.fullName || 'Giảng viên NHB Education').trim();
                        const isKevin = displayName.toLowerCase().includes('kevin');
                        const rawPhoto = lecturer.avatar || (isKevin ? '/images/featured-lecturer.jpg' : '');
                        const photoSrc = rawPhoto ? avatarUrl(rawPhoto) : '';
                        const showPhoto = Boolean(photoSrc) && !brokenFacultyImages[tutorId];
                        const initial = (displayName.split(/\s+/).slice(-1)[0]?.[0] || 'G').toUpperCase();

                        const rawSubjects: string[] = Array.isArray(lecturer.subjectsTaught) && lecturer.subjectsTaught.length > 0
                          ? lecturer.subjectsTaught
                          : Array.isArray(lecturer.subjects)
                            ? lecturer.subjects
                            : [];
                        const subjectLine = rawSubjects.length > 0
                          ? `Gia sư môn ${rawSubjects.slice(0, 2).join(' · ')}${rawSubjects.length > 2 ? ` +${rawSubjects.length - 2}` : ''}`
                          : lecturer.title || 'Gia sư NHB Education';

                        const ratingNum = Number(lecturer.rating || 0);
                        const expNum = Number(lecturer.experienceYears || 0);
                        const metaParts: string[] = [];
                        if (ratingNum > 0) metaParts.push(`★ ${ratingNum}`);
                        if (expNum > 0) metaParts.push(`${expNum} năm kinh nghiệm`);

                        return (
                          <Link
                            className="overview-faculty-card"
                            key={tutorId}
                            to={`/tutors/${tutorId}`}
                            aria-label={`Xem hồ sơ gia sư ${displayName}`}
                            onClick={(e) => {
                              if (facultyDraggedRef.current || Date.now() - facultyScrollTsRef.current < 250) {
                                e.preventDefault();
                                facultyDraggedRef.current = false;
                              }
                            }}
                          >
                            <div className="overview-faculty-avatar">
                              {showPhoto ? (
                                <img
                                  src={photoSrc}
                                  alt={displayName}
                                  width={112}
                                  height={112}
                                  loading="lazy"
                                  onError={() => setBrokenFacultyImages((prev) => ({ ...prev, [tutorId]: true }))}
                                />
                              ) : (
                                <span className="overview-faculty-initial" aria-hidden="true">{initial}</span>
                              )}
                            </div>
                            <h3>{displayName}</h3>
                            <p className="overview-faculty-role">{subjectLine}</p>
                            {lecturer.bio && <p className="overview-faculty-bio">{lecturer.bio}</p>}
                            {metaParts.length > 0 && <span className="overview-faculty-meta">{metaParts.join(' · ')}</span>}
                          </Link>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      className={`overview-faculty-nav overview-faculty-nav-next${canNextFaculty ? '' : ' is-hidden'}`}
                      aria-label="Xem gia sư tiếp theo"
                      aria-hidden={!canNextFaculty}
                      tabIndex={canNextFaculty ? 0 : -1}
                      onClick={() => scrollFacultyBy(1)}
                    >
                      <ChevronRight size={20} />
                    </button>
                  </div>
                );
              })()}
            </section>
          </section>
        )}

        {activeTab === 'tutors' && (
          <div className="tc-tutors-v2-host">
            {routeTutorId ? (
              <TutorProfile
                tutorIdProp={routeTutorId}
                onBook={(tutor: any) => {
                  setBookingMessage('');
                  setBookingStartDate(getLocalDateKey(new Date()));
                  setBookingEndDate('');
                  setBookingSubject(tutor.subjects?.[0] || tutor.subjectsTaught?.[0] || '');
                  const freeSlots: Array<{ day: string; shift: string }> = Array.isArray(tutor.availability) ? tutor.availability : [];
                  const dayToNum: Record<string, number> = {
                    'Chủ Nhật': 0, 'Thứ 2': 1, 'Thứ 3': 2, 'Thứ 4': 3, 'Thứ 5': 4, 'Thứ 6': 5, 'Thứ 7': 6,
                  };
                  const shiftToTime: Record<string, string> = { 'Sáng': '08:00', 'Chiều': '14:00', 'Tối': '18:00' };
                  if (freeSlots.length > 0) {
                    const byShift = new Map<string, number[]>();
                    for (const slot of freeSlots) {
                      const dayNum = dayToNum[slot.day];
                      if (dayNum === undefined) continue;
                      const arr = byShift.get(slot.shift) || [];
                      if (!arr.includes(dayNum)) arr.push(dayNum);
                      byShift.set(slot.shift, arr);
                    }
                    const preferred = Array.from(byShift.entries()).find(([, d]) => d.length >= 2) || Array.from(byShift.entries())[0];
                    if (preferred) {
                      const [shiftName, d] = preferred;
                      setBookingTime(shiftToTime[shiftName] || '18:00');
                      setBookingDay(d[0]);
                      setBookingSecondDay(d[1] ?? ((d[0] + 1) % 7));
                    }
                  }
                  const hourlyRateValue = Number(tutor.hourlyRate || tutor.fee || 0);
                  const targetTutorId = String(tutor._id || tutor.id || '');
                  setBookingTutor({
                    ...tutor,
                    _id: targetTutorId,
                    hourlyRate: hourlyRateValue,
                    pricePerSession: Number(tutor.pricePerSession || 0) || Math.round((hourlyRateValue * 90) / 60),
                  });
                  if (targetTutorId) {
                    getTutor(targetTutorId)
                      .then((fresh: any) => {
                        const detail = fresh?.data && typeof fresh.data === 'object' ? fresh.data : fresh;
                        if (!detail || typeof detail !== 'object') return;
                        setBookingTutor((current: any) => (
                          current && String(current._id || current.id) === targetTutorId
                            ? {
                                ...current,
                                ...(Array.isArray(detail.busySlots) ? { busySlots: detail.busySlots } : {}),
                                ...(Array.isArray(detail.bookedSlots) ? { bookedSlots: detail.bookedSlots } : {}),
                                ...(Array.isArray(detail.availability) ? { availability: detail.availability } : {}),
                              }
                            : current
                        ));
                      })
                      .catch(() => {});
                  }
                }}
              />
            ) : (
              <TutorList />
            )}
          </div>
        )}

        {activeTab === 'tutors' && (
          <>
            <div className="student-banner">
              <h1>Tìm gia sư</h1>
            </div>
            <div className="tutor-filter-bar">
              <div className="search-input-wrapper"><Search size={16} className="search-icon-abs"/><input type="search" placeholder="Tìm theo tên gia sư hoặc môn học" value={searchTerm} onChange={(event)=>setSearchTerm(event.target.value)}/></div>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Layers size={15} style={{ position: 'absolute', left: 12, color: '#CA8A04', pointerEvents: 'none' }}/>
                <select className="filter-select" style={{ paddingLeft: 34 }} value={selectedSubject} onChange={(event)=>setSelectedSubject(event.target.value)}>
                  <option value="__all__">Tất cả môn dạy</option>
                  {[...new Set(tutors.flatMap((tutor:any)=>Array.isArray(tutor.subjectsTaught)&&tutor.subjectsTaught.length?tutor.subjectsTaught:Array.isArray(tutor.subjects)?tutor.subjects:[]))].map((subject)=><option key={subject} value={subject}>{subject}</option>)}
                </select>
              </div>
            </div>
            <div className="tutor-card-list">
              {tutorsLoading&&<p role="status">Đang tải danh sách gia sư…</p>}
              {tutorsError&&<p role="alert" style={{color:'#b91c1c'}}>{tutorsError}</p>}
              {!tutorsLoading&&!tutorsError&&tutors.length===0&&<p>Không tìm thấy gia sư phù hợp.</p>}
              {tutors.map((tutor:any)=><article className="tutor-profile-card" key={tutor._id}>
                <div style={{display:'flex',gap:20,alignItems:'flex-start',flex:1}}>
                  {tutor.avatar?<img className="tutor-avatar-box" src={tutor.avatar} alt={tutor.fullName||tutor.name}/>:<div className="tutor-avatar-box"><User size={32}/></div>}
                  <div style={{flex:1}}>
                    <div className="tutor-tags-row"><span className="tag-yellow">★ {tutor.rating||5} ({tutor.reviewCount||0} đánh giá)</span><span className="tag-purple">{tutor.title||'Gia sư NHB Education'}</span></div>
                    <h2 className="tutor-course-title" style={{fontSize:20,marginBottom:6}}>{tutor.fullName||tutor.name}</h2>
                    <div className="tutor-meta-info" style={{marginBottom:8,color:'#B45309',fontWeight:700}}>Môn dạy: {(tutor.subjectsTaught?.length?tutor.subjectsTaught:tutor.subjects||[]).join(', ')||'Chưa cập nhật'}</div>
                    {tutor.bio && <div className="tutor-desc-box">{tutor.bio}</div>}
                    {tutor.teachingForm && <div className="tutor-meta-info"><span>Hình thức: {tutor.teachingForm}</span></div>}
                  </div>
                </div>
                <div className="tutor-card-right"><div><div className="price-text">{formatVnd(Number(tutor.pricePerSession || Number(tutor.pricePer25Min||0)*90/25))}<span style={{fontSize:12,fontWeight:500}}>/buổi 90 phút</span></div><div className="price-sub">Học phí tham khảo</div></div><button className="btn-primary-custom" onClick={()=>{setBookingMessage('');setBookingEndDate('');setBookingStartDate(getLocalDateKey(new Date()));setBookingSubject(tutor.subjectsTaught?.[0]||tutor.subjects?.[0]||'');setBookingTutor(tutor);}}>Đặt lịch học ngay</button></div>
              </article>)}
            </div>
          </>
        )}

        {activeTab === 'courses' && (
          <section className="student-courses-panel student-my-classes-panel">
            <header className="student-my-classes-hero">
              <div className="student-my-classes-hero-copy">
                <span className="student-my-classes-kicker"><Sparkles size={14} /> KHÔNG GIAN HỌC TẬP</span>
                <h2>Lớp học của tôi</h2>
                <p>Một nơi để theo dõi lịch học, học phí và hành trình tiến bộ của bạn.</p>
              </div>
              <div className="student-my-classes-hero-art" aria-hidden="true">
                <span className="student-my-classes-orbit" />
                <span className="student-my-classes-art-icon"><BookOpen size={34} /></span>
                <span className="student-my-classes-art-label">LỘ TRÌNH HỌC TẬP</span>
                <span className="student-my-classes-art-dots">••••</span>
              </div>
            </header>
            <div className="student-my-classes-stats">
              <article>
                <span className="student-my-classes-stat-icon is-blue"><Layers size={18} /></span>
                <div><small>TỔNG SỐ LỚP</small><strong>{enrollments.length}</strong></div>
              </article>
              <article>
                <span className="student-my-classes-stat-icon is-green"><CheckCircle2 size={18} /></span>
                <div><small>ĐANG HỌC</small><strong>{activeCourseCount}</strong></div>
              </article>
              <article>
                <span className="student-my-classes-stat-icon is-amber"><Clock3 size={18} /></span>
                <div><small>ĐANG CHỜ XỬ LÝ</small><strong>{waitingCourseCount}</strong></div>
              </article>
            </div>
            <div className="student-my-classes-list-heading">
              <div><span>QUẢN LÝ LỚP HỌC</span><h3>Danh sách lớp học</h3></div>
              <span>{enrollments.length} lớp</span>
            </div>
            {enrollments.length === 0 ? (
              <div className="student-my-classes-empty">
                <span><BookOpen size={22} /></span>
                <strong>Bạn chưa có lớp học nào</strong>
                <p>Hãy tìm gia sư phù hợp để bắt đầu hành trình học tập của mình.</p>
              </div>
            ) : (
              <div className="student-enrollment-list student-my-classes-list">
                {enrollments.map((item) => (
                  <article className={`student-my-class-card is-${enrollmentBadge(item)}`} key={item._id}>
                    <header className="student-my-class-card-heading">
                      <div>
                        <span>LỚP {item.className}</span>
                        <h3>{item.subject}</h3>
                      </div>
                      <span className={`student-my-class-status enrollment-status-${enrollmentBadge(item)}`}>
                        {enrollmentLabel(item)}
                      </span>
                    </header>
                    <div className="student-my-class-tutor">
                      <span><GraduationCap size={17} /></span>
                      <div><small>GIA SƯ</small><strong>{item.tutorName}</strong></div>
                    </div>
                    <div className="student-my-class-details">
                      {item.feePerSession ? (
                        <>
                          <div><small>HỌC PHÍ MỖI BUỔI</small><strong>{formatVnd(item.feePerSession)}</strong></div>
                          <div><small>TỔNG KHÓA HỌC</small><strong>{item.totalSessions || 0} buổi · {formatVnd(item.tuitionFee || 0)}</strong></div>
                        </>
                      ) : (
                        <p>Chưa có báo giá cho lớp đăng ký cũ.</p>
                      )}
                      <div className="student-my-class-schedule">
                        <span><CalendarDays size={15} /></span>
                        <div><small>LỊCH HỌC</small><strong>{item.dayOfWeek !== undefined ? getEnrollmentDaysLabel(item.daysOfWeek, item.dayOfWeek) : 'Chưa xếp'} · {item.startTime || 'Chưa xếp giờ'}</strong></div>
                      </div>
                      <div className="student-my-class-schedule">
                        <span><Clock3 size={15} /></span>
                        <div><small>THỜI HẠN</small><strong>{item.startDate || 'Chưa có ngày bắt đầu'} – {item.endDate || 'Chưa có ngày kết thúc'}</strong></div>
                      </div>
                    </div>
                    <button className="btn-outline-custom student-my-class-details-button" onClick={() => { setSelectedLessonDate(null); setMaterialDownloadError(''); setSelectedLesson(item); }}>
                      Xem thông tin lớp <ArrowUpRight size={15} />
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'payments' && <StudentPayments enrollments={enrollments} />}

        {activeTab === 'profile' && (
          <section className="student-profile-panel">
            <header className="student-profile-heading"><User size={22} color="#CA8A04"/><div><h2>Hồ sơ học viên &amp; phụ huynh</h2><p>Quản lý thông tin cá nhân, liên hệ và bảo mật tài khoản học tập của bạn.</p></div></header>
            <form onSubmit={handleSaveProfile} className="student-profile-form">
              <label>Họ và tên học viên<input type="text" value={studentInfo.name} onChange={(event)=>setStudentInfo({...studentInfo,name:event.target.value})} required /></label>
              <label>Email đăng nhập<input type="email" value={studentInfo.email} disabled /></label>
              <label>Số điện thoại học viên<input type="tel" value={studentInfo.phone} onChange={(event)=>setStudentInfo({...studentInfo,phone:event.target.value})} /></label>
              <div className="student-profile-form-field">
                <span>Giới tính</span>
                <BookingSelect
                  label="Giới tính"
                  value={studentInfo.gender}
                  options={[{ label: 'Chọn giới tính', value: '' }, { label: 'Nam', value: 'Nam' }, { label: 'Nữ', value: 'Nữ' }, { label: 'Khác', value: 'Khác' }]}
                  onChange={(gender) => setStudentInfo({...studentInfo,gender})}
                />
              </div>
              <label>Năm sinh<input type="number" min="1900" max={new Date().getFullYear()} placeholder="Ví dụ: 2007" value={studentInfo.birthYear} onChange={(event)=>setStudentInfo({...studentInfo,birthYear:event.target.value})} /></label>
              <label>Cấp học / khối lớp<input type="text" value={studentInfo.grade} onChange={(event)=>setStudentInfo({...studentInfo,grade:event.target.value})} /></label>
              <label>Họ tên phụ huynh<input type="text" value={studentInfo.parentName} onChange={(event)=>setStudentInfo({...studentInfo,parentName:event.target.value})} /></label>
              <label>Số điện thoại phụ huynh<input type="tel" value={studentInfo.parentPhone} onChange={(event)=>setStudentInfo({...studentInfo,parentPhone:event.target.value})} /></label>
              <button type="submit" className="btn-primary-custom"><Save size={16}/> Lưu thay đổi thông tin</button>
            </form>
            <section className="student-profile-subjects">
              <header>
                <div><h3>Môn học đã đăng ký</h3><p>Các môn đã đăng ký hoặc đang chờ gia sư xác nhận.</p></div>
                <span>{registeredSubjects.length} môn</span>
              </header>
              {registeredSubjects.length === 0 ? <p>Bạn chưa đăng ký môn học nào.</p> : (
                <div className="student-profile-subject-list">
                  {registeredSubjects.map((subject) => (
                    <span className="student-profile-subject" key={subject}><CheckCircle2 size={16}/>{subject}</span>
                  ))}
                </div>
              )}
            </section>
            <div className="student-profile-enrollments">
              <h3>Lớp học &amp; yêu cầu đăng ký</h3>
              {enrollments.length === 0 ? <p>Bạn chưa đăng ký lớp học nào.</p> : enrollments.map((item) => (
                <article key={item._id}>
                  <strong>{item.className} · {item.subject}</strong>
                  <span className={`enrollment-status enrollment-status-${enrollmentBadge(item)}`}>{enrollmentLabel(item)}</span>
                  <span>Gia sư: {item.tutorName}</span>
                  <span>Lịch: {getEnrollmentDaysLabel(item.daysOfWeek, item.dayOfWeek) || 'Chưa xếp'} · {item.startTime || 'Chưa xếp giờ'}</span>
                  <span>Thời hạn: {item.startDate || 'Chưa có ngày bắt đầu'} – {item.endDate || 'Chưa có ngày kết thúc'}</span>
                </article>
              ))}
            </div>
          </section>
        )}

      {bookingTutor && (
        <div className="booking-modal-backdrop" onClick={() => setBookingTutor(null)}>
          <section className="booking-modal" onClick={(event) => event.stopPropagation()}>
            <header className="booking-modal-header"><div className="booking-modal-icon"><CalendarDays size={19}/></div><div><h2>Xếp lịch lớp học</h2><p>Chọn môn, lịch hàng tuần và thời hạn học</p></div><button className="booking-modal-close" onClick={() => setBookingTutor(null)}>×</button></header>
            <div className="booking-tutor-summary"><span className="booking-tutor-avatar"><User size={18}/></span><div><small>GIA SƯ</small><strong>{bookingTutor.name || bookingTutor.fullName}</strong></div></div>
            <div className="booking-modal-fields">
              <label className="booking-field booking-field-subject"><span>Môn học</span><input value={bookingSubject} onChange={(event)=>setBookingSubject(event.target.value)} placeholder="Ví dụ: Toán học" required /></label>
              <label className="booking-field"><span>Ngày bắt đầu</span><input type="date" value={bookingStartDate} min={getLocalDateKey(new Date())} max={bookingEndDate || undefined} onChange={(event)=>{const date=event.target.value;setBookingStartDate(date);if(bookingEndDate&&bookingEndDate<date)setBookingEndDate('');}} required /></label>
              <label className="booking-field"><span>Ngày kết thúc</span><input type="date" value={bookingEndDate} min={bookingStartDate} onChange={(event)=>setBookingEndDate(event.target.value)} required /></label>
              <div className="booking-field booking-field-choice">
                <span className="booking-field-choice-label"><CalendarDays size={15}/>Ngày học hàng tuần</span>
                <BookingSelect
                  label="Ngày học hàng tuần"
                  value={bookingDay}
                  options={['Thứ 2','Thứ 3','Thứ 4','Thứ 5','Thứ 6','Thứ 7','Chủ Nhật'].map((day,index)=>{
                    const value = (index+1)%7;
                    const busy = isTutorSlotBusy(bookingTutor, value, bookingShift, bookingStartDate, bookingEndDate);
                    return { label: busy ? `${day} — Gia sư đã bận` : day, value, disabled: busy };
                  })}
                  onChange={(day) => { setBookingDay(day); if (day === bookingSecondDay) setBookingSecondDay((day + 1) % 7); }}
                />
                <BookingSelect
                  label="Buổi thứ hai trong tuần"
                  value={bookingSecondDay}
                  options={['Thứ 2','Thứ 3','Thứ 4','Thứ 5','Thứ 6','Thứ 7','Chủ Nhật'].map((day,index)=>{
                    const value = (index+1)%7;
                    const busy = isTutorSlotBusy(bookingTutor, value, bookingShift, bookingStartDate, bookingEndDate);
                    return { label: busy ? `${day} — Gia sư đã bận` : day, value, disabled: busy };
                  }).filter((day)=>day.value!==bookingDay)}
                  onChange={setBookingSecondDay}
                />
              </div>
              <div className="booking-field booking-field-choice">
                <span className="booking-field-choice-label"><Clock3 size={15}/>Giờ bắt đầu</span>
                <BookingSelect
                  label="Giờ bắt đầu"
                  value={bookingTime}
                  options={['08:00','10:00','14:00','18:00','20:00'].map((time)=>{
                    const shift = getShiftFromTime(time);
                    const busy = bookingDays.some((day) => isTutorSlotBusy(bookingTutor, day, shift, bookingStartDate, bookingEndDate));
                    return { label: busy ? `${time} — Gia sư đã bận` : time, value: time };
                  })}
                  onChange={setBookingTime}
                />
              </div>
            </div>
            <div style={{ margin: '14px 0', padding: '14px 16px', borderRadius: 14, background: '#fff9df', border: '1px solid #f5df8b', color: '#713f12' }}>
              <strong>Dự tính học phí khóa học</strong>
              {bookingHourlyRate > 0 && (
                <div style={{ marginTop: 4, fontSize: 13 }}>
                  Học phí gia sư: {formatVnd(bookingHourlyRate)} / giờ → {formatVnd(bookingFeePerSession)} / buổi (90 phút)
                </div>
              )}
              <div style={{ marginTop: 6 }}>{formatVnd(bookingFeePerSession)} / buổi × {bookingScheduledSessionCount} buổi = <strong>{formatVnd(bookingCourseTotal)}</strong></div>
              <small>{bookingEndDate
                ? 'Số buổi được tính theo ngày học và khoảng thời gian đã chọn. Mỗi buổi dài 90 phút.'
                : 'Chọn ngày kết thúc để tính số buổi và tổng học phí.'}</small>
            </div>
            {bookingFeePerSession <= 0 && <p className="booking-modal-message" role="status">Trung tâm chưa thiết lập học phí cho khóa này.</p>}
            {bookingEndDate && bookingScheduledSessionCount === 0 && <p className="booking-modal-message" role="status">Khoảng thời gian đã chọn không có buổi học theo các ngày trong tuần.</p>}
            {bookingScheduledSessionCount > 500 && <p className="booking-modal-message" role="status">Khóa học không thể vượt quá 500 buổi.</p>}
            {bookingConflictWarning && <p className="booking-modal-message" role="alert">{bookingConflictWarning}</p>}
            {bookingMessage&&<p className="booking-modal-message" role="status">{bookingMessage}</p>}
            <footer className="booking-modal-footer"><button className="booking-cancel-button" onClick={()=>setBookingTutor(null)}>Hủy</button><button className="booking-confirm-button" onClick={saveEnrollment} disabled={bookingFeePerSession <= 0 || !bookingEndDate || bookingScheduledSessionCount <= 0 || bookingScheduledSessionCount > 500 || bookingBusyDays.length > 0}><Save size={17}/> Xác nhận đăng ký</button></footer>
          </section>
        </div>
      )}
      {selectedLesson && (
        <div className="booking-modal-backdrop" onClick={()=>setSelectedLesson(null)}>
          <section className="booking-modal lesson-details-modal" onClick={(event)=>event.stopPropagation()}>
            <header className="booking-modal-header"><div className="booking-modal-icon"><CalendarDays size={19}/></div><div><h2>Thông tin lớp học</h2><p>Chi tiết lịch học của bạn</p></div><button className="booking-modal-close" onClick={()=>setSelectedLesson(null)}>×</button></header>
            <div className="lesson-details-card"><small>CA HỌC</small><p>{selectedLessonDate?selectedLessonDate.toLocaleDateString('vi-VN',{weekday:'long',day:'2-digit',month:'2-digit',year:'numeric'}):getEnrollmentDaysLabel(selectedLesson.daysOfWeek, selectedLesson.dayOfWeek)} · {selectedLesson.startTime||'Chưa xếp giờ'} · {selectedLesson.durationMinutes||90} phút</p><small>Thời hạn: {selectedLesson.startDate||'Chưa có ngày bắt đầu'} – {selectedLesson.endDate||'Chưa có ngày kết thúc'}</small></div>
            <div className="lesson-details-card"><small>HỌC SINH &amp; MÔN HỌC</small><h3>{studentInfo.name}</h3><p>Lớp {selectedLesson.className} · {selectedLesson.subject}</p><p>Gia sư: {selectedLesson.tutorName}</p><p>Điểm danh: {selectedLesson.attendanceStatus==='attended'?'Đã điểm danh':'Chưa điểm danh'}</p></div>
            {canAccessLessons(selectedLesson) && (
              <div className="lesson-details-links"><p>Phòng học: {selectedLesson.meetingLink?<a href={selectedLesson.meetingLink} target="_blank" rel="noreferrer">Mở phòng học</a>:'Chưa cập nhật'}</p><p>Giáo trình: {selectedLesson.curriculumLink?<a href={selectedLesson.curriculumLink} target="_blank" rel="noreferrer">Xem giáo trình</a>:'Chưa cập nhật'}</p></div>
            )}
            <div className="lesson-details-card student-class-materials">
              <small>TÀI LIỆU LỚP HỌC</small>
              {!canAccessLessons(selectedLesson) ? (
                <p className="student-class-material-empty">Tài liệu sẽ mở sau khi lớp được duyệt và trung tâm xác nhận học phí.</p>
              ) : selectedLesson.materials?.length ? (
                <div className="student-class-material-list">
                  {selectedLesson.materials.map((material) => (
                    <div className="student-class-material-row" key={material._id}>
                      <FileText size={16}/>
                      <span><strong>{material.name}</strong><small>{material.size < 1024 * 1024 ? `${Math.max(1, Math.round(material.size / 1024))} KB` : `${(material.size / (1024 * 1024)).toFixed(1)} MB`}</small></span>
                      <button type="button" disabled={downloadingMaterialId === material._id} onClick={() => void handleDownloadClassMaterial(selectedLesson, material)}>
                        <Download size={15}/>{downloadingMaterialId === material._id ? 'Đang tải...' : 'Tải xuống'}
                      </button>
                    </div>
                  ))}
                </div>
              ) : <p className="student-class-material-empty">Gia sư chưa gửi tài liệu cho lớp này.</p>}
              {materialDownloadError && <p className="student-class-material-error" role="alert">{materialDownloadError}</p>}
            </div>
            <footer className="booking-modal-footer"><button className="booking-cancel-button" onClick={()=>setSelectedLesson(null)}>Đóng</button></footer>
          </section>
        </div>
      )}
      </main>
      </div>
    </div>
  );
}
