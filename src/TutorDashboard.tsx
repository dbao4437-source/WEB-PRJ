import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  BadgeCheck,
  BookOpen,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  GraduationCap,
  History,
  LayoutDashboard,
  MapPin,
  RefreshCw,
  Save,
  Search,
  Star,
  Target,
  Users,
  Download,
  FileText,
  Upload,
  X,
} from 'lucide-react';
import AppSidebar from './components/AppSidebar';
import './TutorDashboard.css';
import { useSearchParams } from 'react-router-dom';
import AvailabilityGrid from './components/AvailabilityGrid.jsx';
import ConfirmDialog from './components/shared/ConfirmDialog.jsx';
import TutorProfileTab from './components/TutorProfileTab';
import type { MergedTutorProfile } from './components/TutorProfileTab';
import { getMyTutorProfile, getTutor, updateAvailability } from './api/tutorApi.js';
import { avatarUrl } from './utils/avatarUrl.js';
import ThemeSwitch from './components/ThemeSwitch';

type LessonSession = {
  lessonDate: string;
  completedAt?: string | null;
  rating?: number;
  feedback?: string;
};

type LessonCancellationRequest = {
  _id?: string;
  lessonDate: string;
  reason: string;
  proposedSchedules: Array<{ date: string; time: string }>;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt?: string;
};

type MakeupSchedule = { date: string; time: string };

type ClassMaterial = {
  _id: string;
  name: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
};

type TutorEnrollment = {
  _id: string;
  studentId: string;
  studentName: string;
  grade: string;
  subject: string;
  className: string;
  dayOfWeek?: number;
  daysOfWeek?: number[];
  startTime?: string;
  startDate?: string;
  endDate?: string;
  timeZone?: string;
  durationMinutes?: number;
  feePerSession?: number;
  totalSessions?: number;
  tuitionFee?: number;
  paymentStatus?: 'unpaid' | 'pending_confirmation' | 'paid';
  paymentRecipient?: 'center' | null;
  tutorPayout?: { amount: number; paidAt: string } | null;
  materials?: ClassMaterial[];
  meetingLink?: string;
  curriculumLink?: string;
  enrolledAt?: string;
  status: 'pending' | 'active' | 'rejected';
  sessions?: LessonSession[];
  cancellationRequests?: LessonCancellationRequest[];
};

type TutorProfile = {
  fullName: string;
  email: string;
  phone: string;
  avatar: string;
  gender: string;
  birthYear: number | null;
  region: string;
  city: string;
  educationLevel: string;
  institution: string;
  major: string;
  title: string;
  subjectsTaught: string[];
  pricePerSession: number;
  bio: string;
};

type TutorDashboardData = {
  profile: TutorProfile;
  enrollments: TutorEnrollment[];
};

type WeekDay = {
  key: string;
  day: number;
  date: string;
  label: string;
};

type WeekView = {
  days: WeekDay[];
  rangeLabel: string;
};

type HistoryItem = {
  enrollment: TutorEnrollment;
  session: LessonSession;
};

const dayLabels = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
const getEnrollmentDaysLabel = (enrollment: TutorEnrollment) =>
  (enrollment.daysOfWeek?.length ? enrollment.daysOfWeek : [enrollment.dayOfWeek])
    .filter((day): day is number => Number.isInteger(day))
    .map((day) => dayLabels[day])
    .join(' & ');
const regions = ['Miền Bắc', 'Miền Trung', 'Miền Nam'];
const educationLevels = ['THPT', 'Cao đẳng', 'Đại học', 'Thạc sĩ', 'Tiến sĩ'];
const maxTutorBirthYear = new Date().getFullYear() - 15;
const teachingSubjectGroups = [
  {
    title: 'Ngoại ngữ',
    subjects: ['Tiếng Anh giao tiếp', 'Tiếng Anh trẻ em', 'IELTS', 'TOEIC', 'TOEFL', 'Tiếng Trung (HSK)', 'Tiếng Nhật (JLPT)', 'Tiếng Hàn (TOPIK)'],
  },
  {
    title: 'Văn hóa & học thuật',
    subjects: ['Toán học', 'Vật lý', 'Hóa học', 'Sinh học', 'Ngữ văn', 'Lịch sử', 'Địa lý', 'Tin học'],
  },
];
const presetTeachingSubjects = new Set(teachingSubjectGroups.flatMap((group) => group.subjects));
const timeSlots = Array.from({ length: 48 }, (_, index) => {
  const hour = String(Math.floor(index / 2)).padStart(2, '0');
  const minute = index % 2 === 0 ? '00' : '30';
  return { time: `${hour}:${minute}`, minutes: index * 30 };
});
const quickCancellationReasons = [
  'Bận việc đột xuất',
  'Ốm / sức khỏe không đảm bảo',
  'Sự cố mạng / mất điện',
  'Việc gia đình',
];
const emptyMakeupSchedules = (): MakeupSchedule[] => Array.from({ length: 3 }, () => ({ date: '', time: '' }));

const getLocalDateKey = (date: Date) => {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 10);
};

const addDaysToDateKey = (dateKey: string, days: number) => {
  const date = new Date(`${dateKey}T12:00:00`);
  date.setDate(date.getDate() + days);
  return getLocalDateKey(date);
};

const getZonedDateKey = (date: Date, timeZone = 'Asia/Ho_Chi_Minh') => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
};

const getLatestScheduledDate = (enrollment: TutorEnrollment, today: Date) => {
  const scheduledDays = enrollment.daysOfWeek?.length ? enrollment.daysOfWeek : [enrollment.dayOfWeek];
  if (!scheduledDays.some((day) => Number.isInteger(day))) return '';
  const date = new Date(`${getZonedDateKey(today, enrollment.timeZone)}T12:00:00Z`);
  for (let daysBack = 0; daysBack < 370; daysBack += 1) {
    const candidate = new Date(date);
    candidate.setUTCDate(date.getUTCDate() - daysBack);
    const dateKey = candidate.toISOString().slice(0, 10);
    if (scheduledDays.includes(candidate.getUTCDay())
      && (!enrollment.startDate || dateKey >= enrollment.startDate)
      && (!enrollment.endDate || dateKey <= enrollment.endDate)) {
      return dateKey;
    }
  }
  return '';
};

const getNextScheduledDate = (enrollment: TutorEnrollment, now: Date) => {
  const scheduledDays = enrollment.daysOfWeek?.length ? enrollment.daysOfWeek : [enrollment.dayOfWeek];
  if (!scheduledDays.some((day) => Number.isInteger(day)) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(enrollment.startTime || '')) return '';
  const timeZone = enrollment.timeZone || 'Asia/Ho_Chi_Minh';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  const todayKey = `${values.year}-${values.month}-${values.day}`;
  const currentTime = `${values.hour}:${values.minute}`;
  const startKey = enrollment.startDate && enrollment.startDate > todayKey
    ? enrollment.startDate
    : todayKey;
  const candidate = new Date(`${startKey}T12:00:00Z`);
  for (let daysAhead = 0; daysAhead < 7; daysAhead += 1) {
    if (scheduledDays.includes(candidate.getUTCDay())) break;
    candidate.setUTCDate(candidate.getUTCDate() + 1);
  }
  if (startKey === todayKey && candidate.toISOString().slice(0, 10) === todayKey && enrollment.startTime! <= currentTime) {
    candidate.setUTCDate(candidate.getUTCDate() + 1);
    while (!scheduledDays.includes(candidate.getUTCDay())) candidate.setUTCDate(candidate.getUTCDate() + 1);
  }
  const candidateKey = candidate.toISOString().slice(0, 10);
  if (enrollment.endDate && candidateKey > enrollment.endDate) return '';
  return candidateKey;
};

const getWeekOffsetForDate = (dateKey: string) => {
  const target = new Date(`${dateKey}T12:00:00`);
  const targetMonday = new Date(target.getFullYear(), target.getMonth(), target.getDate());
  targetMonday.setDate(targetMonday.getDate() - ((targetMonday.getDay() + 6) % 7));
  const today = new Date();
  const currentMonday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  currentMonday.setDate(currentMonday.getDate() - ((currentMonday.getDay() + 6) % 7));
  return Math.round((targetMonday.getTime() - currentMonday.getTime()) / (7 * 24 * 60 * 60 * 1000));
};

const buildWeek = (offset: number): WeekView => {
  const today = new Date();
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7) + offset * 7);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return {
      key: getLocalDateKey(date),
      day: date.getDay(),
      date: date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }),
      label: dayLabels[date.getDay()],
    };
  });
  return {
    days,
    rangeLabel: `${days[0].date} – ${days[6].date}`,
  };
};

const getCurrentMonthKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

const emptyProfile: TutorProfile = {
  fullName: '',
  email: '',
  phone: '',
  avatar: '',
  gender: '',
  birthYear: null,
  region: '',
  city: '',
  educationLevel: '',
  institution: '',
  major: '',
  title: '',
  subjectsTaught: [],
  pricePerSession: 0,
  bio: '',
};

const readApiResponse = async (response: Response) => {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.toLocaleLowerCase().includes('application/json')) {
    throw new Error('Không thể tải dữ liệu. Vui lòng thử lại.');
  }
  return response.json();
};

const formatCurrency = (amount: number) => `VND ${Math.round(amount).toLocaleString('vi-VN')}`;
const formatFileSize = (size: number) => size < 1024 * 1024
  ? `${Math.max(1, Math.round(size / 1024))} KB`
  : `${(size / (1024 * 1024)).toFixed(1)} MB`;
const formatLessonTimeRange = (startTime: string | undefined, durationMinutes: number) => {
  if (!startTime || !/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime)) return startTime || 'Chưa xếp giờ';
  const [hours, minutes] = startTime.split(':').map(Number);
  const endMinutes = (hours * 60 + minutes + durationMinutes) % (24 * 60);
  const endTime = `${String(Math.floor(endMinutes / 60)).padStart(2, '0')}:${String(endMinutes % 60).padStart(2, '0')}`;
  return `${startTime} đến ${endTime}`;
};
const formatLessonDate = (date: string | undefined) => date
  ? new Date(`${date}T12:00:00`).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
  : 'Chưa cập nhật';

export default function TutorDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [profile, setProfile] = useState<TutorProfile>(emptyProfile);
  const [enrollments, setEnrollments] = useState<TutorEnrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [subjectsInput, setSubjectsInput] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const showTutorProfileV2 = true;
  const [profileDirty, setProfileDirty] = useState(false);
  const [pendingTab, setPendingTab] = useState<string | null>(null);
  const prevTabRef = React.useRef(activeTab);
  const [tutorProfileIdV2, setTutorProfileIdV2] = useState('');
  const [busySlots, setBusySlots] = useState<Array<{ day: string; shift: string }>>([]);
  const [bookedSlotsV2, setBookedSlotsV2] = useState<Array<{ day: string; shift: string; studentName?: string; subject?: string; startTime?: string }>>([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [savingAvailability, setSavingAvailability] = useState(false);
  const [availabilityMessage, setAvailabilityMessage] = useState('');
  const [availabilityError, setAvailabilityError] = useState('');
  const [bookedSlotsRefreshKey, setBookedSlotsRefreshKey] = useState(0);
  const tutorProfileIdRef = useRef(tutorProfileIdV2);
  tutorProfileIdRef.current = tutorProfileIdV2;

  useEffect(() => {
    const tabFromUrl = searchParams.get('tab');
    if (tabFromUrl && ['overview', 'schedule', 'classes', 'requests', 'history', 'profile'].includes(tabFromUrl)) {
      setActiveTab(tabFromUrl);
    }
  }, [searchParams]);

  useEffect(() => {
    if (prevTabRef.current === 'profile' && activeTab !== 'profile' && profileDirty) {
      setPendingTab(activeTab);
      setActiveTab('profile');
      return;
    }
    prevTabRef.current = activeTab;
    const expected = activeTab === 'overview' ? null : activeTab;
    if (searchParams.get('tab') !== expected) {
      setSearchParams(expected ? { tab: expected } : {}, { replace: true });
    }
  }, [activeTab, profileDirty, searchParams, setSearchParams]);

  useEffect(() => {
    let cancelled = false;
    setAvailabilityLoading(true);
    getMyTutorProfile()
      .then(async (myTutor: MergedTutorProfile) => {
        if (cancelled) return;
        const id = String(myTutor?._id || (myTutor as MergedTutorProfile & { id?: string })?.id || '');
        if (!id) return;
        setTutorProfileIdV2(id);
        const detail = await getTutor(id);
        if (cancelled) return;
        setBusySlots(Array.isArray(detail?.busySlots) ? detail.busySlots : []);
        setBookedSlotsV2(Array.isArray(detail?.bookedSlots) ? detail.bookedSlots : []);
      })
      .catch(() => {
        // Keep silent if tutor profile has not been initialized yet.
      })
      .finally(() => {
        if (!cancelled) setAvailabilityLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  useEffect(() => {
    if (bookedSlotsRefreshKey === 0) return;
    let cancelled = false;
    const syncBookedSlots = async () => {
      try {
        let id = tutorProfileIdRef.current;
        if (!id) {
          const myTutor: MergedTutorProfile = await getMyTutorProfile();
          id = String(myTutor?._id || (myTutor as MergedTutorProfile & { id?: string })?.id || '');
          if (!cancelled && id) setTutorProfileIdV2(id);
        }
        if (!id || cancelled) return;
        const detail = await getTutor(id);
        if (cancelled) return;
        const payload = detail?.data && typeof detail.data === 'object' ? detail.data : detail;
        if (Array.isArray(payload?.bookedSlots)) {
          setBookedSlotsV2(payload.bookedSlots);
        }
      } catch {
        // Keep current bookedSlots if a background refresh temporarily fails.
      }
    };
    void syncBookedSlots();
    return () => {
      cancelled = true;
    };
  }, [bookedSlotsRefreshKey]);

  const handleSaveAvailability = async () => {
    if (!tutorProfileIdV2) {
      setAvailabilityError('Chưa xác định được hồ sơ gia sư để lưu lịch.');
      return;
    }
    setSavingAvailability(true);
    setAvailabilityMessage('');
    setAvailabilityError('');
    try {
      const updated = await updateAvailability(tutorProfileIdV2, { busySlots });
      setBusySlots(Array.isArray(updated?.busySlots) ? updated.busySlots : busySlots);
      setBookedSlotsV2(Array.isArray(updated?.bookedSlots) ? updated.bookedSlots : bookedSlotsV2);
      setAvailabilityMessage('Đã lưu lịch rảnh thành công.');
    } catch (error) {
      setAvailabilityError(error instanceof Error ? error.message : 'Không thể lưu lịch rảnh.');
    } finally {
      setSavingAvailability(false);
    }
  };

  const handleProfileUpdatedV2 = (updated: MergedTutorProfile) => {
    if (updated?._id) setTutorProfileIdV2(String(updated._id));
    setProfile((current) => ({
      ...current,
      fullName: updated.fullName || current.fullName,
      avatar: updated.avatar ?? current.avatar,
      phone: updated.phone ?? current.phone,
      gender: updated.gender ?? current.gender,
      birthYear: updated.birthYear ?? current.birthYear,
      region: updated.region ?? current.region,
      city: updated.city ?? current.city,
      institution: updated.education ?? current.institution,
      major: updated.major ?? current.major,
      title: updated.title ?? current.title,
      bio: updated.bio ?? current.bio,
      subjectsTaught: Array.isArray(updated.subjectsTaught) ? updated.subjectsTaught : current.subjectsTaught,
    }));
    if (Array.isArray(updated.subjectsTaught)) {
      setSubjectsInput(updated.subjectsTaught.join(', '));
    }
  };
  const [isSaving, setIsSaving] = useState(false);
  const [isProfileSaved, setIsProfileSaved] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [requestMessage, setRequestMessage] = useState('');
  const [requestError, setRequestError] = useState('');
  const [requestSearch, setRequestSearch] = useState('');
  const [processingId, setProcessingId] = useState('');
  const [uploadingMaterialId, setUploadingMaterialId] = useState('');
  const [materialFeedback, setMaterialFeedback] = useState<Record<string, { message: string; error: string }>>({});
  const [sessionDates, setSessionDates] = useState<Record<string, string>>({});
  const [latestSessionDates, setLatestSessionDates] = useState<Record<string, string>>({});
  const [todayDateKeys, setTodayDateKeys] = useState<Record<string, string>>({});
  const [reportEnrollment, setReportEnrollment] = useState<TutorEnrollment | null>(null);
  const [reportDate, setReportDate] = useState('');
  const [reportRating, setReportRating] = useState(5);
  const [reportFeedback, setReportFeedback] = useState('');
  const [reportError, setReportError] = useState('');
  const [reportMessage, setReportMessage] = useState('');
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [selectedScheduleLesson, setSelectedScheduleLesson] = useState<{ enrollment: TutorEnrollment; lessonDate: string } | null>(null);
  const [isCancellationFormOpen, setIsCancellationFormOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [selectedQuickReason, setSelectedQuickReason] = useState('');
  const [makeupSchedules, setMakeupSchedules] = useState<MakeupSchedule[]>(emptyMakeupSchedules);
  const [cancelRequestError, setCancelRequestError] = useState('');
  const [cancelRequestSuccess, setCancelRequestSuccess] = useState(false);
  const [cancelRequestMessage, setCancelRequestMessage] = useState('');
  const [isSubmittingCancelRequest, setIsSubmittingCancelRequest] = useState(false);
  const [weekOffset, setWeekOffset] = useState(0);
  const [week, setWeek] = useState<WeekView>(() => buildWeek(0));
  const [scheduleNow] = useState(() => new Date());
  const [timeRange, setTimeRange] = useState('all');
  const [historyMonth, setHistoryMonth] = useState(getCurrentMonthKey);
  const [historyEnrollmentId, setHistoryEnrollmentId] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const loadDashboard = async () => {
      setLoading(true);
      setLoadError('');
      const token = localStorage.getItem('token');
      if (!token) {
        setLoadError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
        setLoading(false);
        return;
      }

      try {
        const response = await fetch('https://web-prj-2eg8.onrender.com/api/auth/tutor/dashboard', {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        const result = await readApiResponse(response);
        if (!response.ok) throw new Error(result.message || 'Không thể tải dữ liệu gia sư');
        const data = result.data as TutorDashboardData;
        const loadedProfile = { ...emptyProfile, ...data.profile };
        const loadedEnrollments = Array.isArray(data.enrollments) ? data.enrollments : [];
        const today = new Date();
        setProfile(loadedProfile);
        setSubjectsInput(loadedProfile.subjectsTaught.join(', '));
        setEnrollments(loadedEnrollments);
        setTodayDateKeys(Object.fromEntries(loadedEnrollments.map((item) => [
          item._id,
          getZonedDateKey(today, item.timeZone),
        ])));
        setLatestSessionDates(Object.fromEntries(loadedEnrollments.map((item) => [
          item._id,
          getLatestScheduledDate(item, today),
        ])));
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        setLoadError(error instanceof Error ? error.message : 'Không thể kết nối đến máy chủ');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    loadDashboard();
    return () => controller.abort();
  }, [refreshKey]);

  useEffect(() => {
    if (activeTab !== 'classes' && activeTab !== 'schedule') return;
    let cancelled = false;
    const refreshPayments = async () => {
      const token = localStorage.getItem('token');
      if (!token) return;
      try {
        const response = await fetch('https://web-prj-2eg8.onrender.com/api/auth/tutor/dashboard', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const result = await readApiResponse(response);
        if (!response.ok || cancelled) return;
        const data = result.data as TutorDashboardData;
        if (Array.isArray(data.enrollments)) setEnrollments(data.enrollments);
      } catch {
        // Keep showing the last loaded classes if a refresh temporarily fails.
      }
    };

    void refreshPayments();
    const refreshInterval = window.setInterval(() => void refreshPayments(), 15000);
    return () => {
      cancelled = true;
      window.clearInterval(refreshInterval);
    };
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== 'schedule') return;
    setBookedSlotsRefreshKey((current) => current + 1);
  }, [activeTab]);

  useEffect(() => {
    if (!selectedScheduleLesson) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedScheduleLesson(null);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [selectedScheduleLesson]);

  const pendingEnrollments = enrollments.filter((item) => item.status === 'pending');
  const awaitingPaymentEnrollments = enrollments.filter((item) => item.status === 'active' && item.paymentStatus !== 'paid');
  const activeEnrollments = enrollments.filter((item) => item.status === 'active' && item.paymentStatus === 'paid');
  const managedEnrollments = [...enrollments].sort((a, b) => {
    const rank = (item: TutorEnrollment) => {
      if (item.status === 'active' && item.paymentStatus === 'paid') return 0;
      if (item.status === 'active' && item.paymentStatus === 'pending_confirmation') return 1;
      if (item.status === 'active') return 2;
      if (item.status === 'pending') return 3;
      return 4;
    };
    return rank(a) - rank(b);
  });
  const uniqueStudentCount = new Set(managedEnrollments.map((item) => item.studentId)).size;
  const historyItems = useMemo<HistoryItem[]>(() => enrollments
    .flatMap((enrollment) => (enrollment.sessions || [])
      .filter((session) => session.completedAt)
      .map((session) => ({ enrollment, session })))
    .sort((a, b) => b.session.lessonDate.localeCompare(a.session.lessonDate)), [enrollments]);
  const monthHistory = historyItems.filter((item) => item.session.lessonDate.startsWith(historyMonth)
    && (!historyEnrollmentId || item.enrollment._id === historyEnrollmentId));
  const historyFilterEnrollment = enrollments.find((item) => item._id === historyEnrollmentId);
  const historyMinutes = monthHistory.reduce((total, item) => total + (item.enrollment.durationMinutes || 90), 0);
  const historyEstimate = (profile.pricePerSession > 0 || monthHistory.some((item) => item.enrollment.feePerSession))
    ? monthHistory.reduce((total, item) => total + (item.enrollment.feePerSession || profile.pricePerSession || 0), 0)
    : 0;
  const profileFields = [
    profile.fullName,
    profile.phone,
    profile.gender,
    profile.birthYear,
    profile.region,
    profile.city,
    profile.educationLevel,
    profile.institution,
    profile.major,
    profile.title,
    subjectsInput.trim(),
  ];
  const profileCompletion = Math.round((profileFields.filter(Boolean).length / profileFields.length) * 100);
  const selectedTeachingSubjects = subjectsInput.split(',').map((subject) => subject.trim()).filter(Boolean);
  const customTeachingSubjects = selectedTeachingSubjects.filter((subject) => !presetTeachingSubjects.has(subject));
  const filteredRequests = pendingEnrollments.filter((item) => {
    const query = requestSearch.trim().toLocaleLowerCase('vi-VN');
    return !query || [item.studentName, item.subject, item.grade, item.className]
      .some((value) => value?.toLocaleLowerCase('vi-VN').includes(query));
  });

  const handleLogout = () => {
    ['token', 'role', 'userId', 'userName', 'userEmail'].forEach((key) => localStorage.removeItem(key));
    navigate('/login');
  };

  const handleRefresh = () => setRefreshKey((current) => current + 1);

  const toggleTeachingSubject = (subject: string, checked: boolean) => {
    const subjects = selectedTeachingSubjects.filter((item) => item !== subject);
    if (checked) subjects.push(subject);
    setSubjectsInput(subjects.join(', '));
  };

  const updateCustomSubjects = (value: string) => {
    const presetSubjects = selectedTeachingSubjects.filter((subject) => presetTeachingSubjects.has(subject));
    const customSubjects = value.split(',').map((subject) => subject.trim()).filter(Boolean);
    setSubjectsInput([...presetSubjects, ...customSubjects].join(', '));
  };

  const handleWeekChange = (offset: number) => {
    const nextOffset = weekOffset + offset;
    setWeekOffset(nextOffset);
    setWeek(buildWeek(nextOffset));
  };

  const handleMonthChange = (offset: number) => {
    const [year, month] = historyMonth.split('-').map(Number);
    const nextMonth = new Date(year, month - 1 + offset, 1);
    setHistoryMonth(`${nextMonth.getFullYear()}-${String(nextMonth.getMonth() + 1).padStart(2, '0')}`);
  };

  const handleSaveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    setIsProfileSaved(false);
    setProfileError('');
    try {
      const response = await fetch('https://web-prj-2eg8.onrender.com/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          fullName: profile.fullName.trim(),
          phone: profile.phone.trim(),
          gender: profile.gender,
          birthYear: profile.birthYear,
          region: profile.region,
          city: profile.city.trim(),
          educationLevel: profile.educationLevel,
          institution: profile.institution.trim(),
          major: profile.major.trim(),
          title: profile.title.trim(),
          subjectsTaught: subjectsInput.split(',').map((subject) => subject.trim()).filter(Boolean),
        }),
      });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.message || 'Không thể cập nhật hồ sơ gia sư');
      const savedProfile = { ...profile, ...result.data, subjectsTaught: result.data.subjectsTaught || [] };
      setProfile(savedProfile);
      setSubjectsInput(savedProfile.subjectsTaught.join(', '));
      localStorage.setItem('userName', savedProfile.fullName);
      setIsProfileSaved(true);
    } catch (error) {
      setProfileError(error instanceof Error ? error.message : 'Không thể kết nối đến máy chủ');
    } finally {
      setIsSaving(false);
    }
  };


  const handleUploadClassMaterial = async (enrollment: TutorEnrollment, file: File) => {
    setMaterialFeedback((items) => ({ ...items, [enrollment._id]: { message: '', error: '' } }));
    if (file.size <= 0 || file.size > 2 * 1024 * 1024) {
      setMaterialFeedback((items) => ({ ...items, [enrollment._id]: { message: '', error: 'Tài liệu phải nhỏ hơn 2 MB.' } }));
      return;
    }

    setUploadingMaterialId(enrollment._id);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Không đọc được tệp.'));
        reader.onerror = () => reject(new Error('Không đọc được tệp đã chọn.'));
        reader.readAsDataURL(file);
      });
      const response = await fetch(`https://web-prj-2eg8.onrender.com/api/auth/tutor/students/${enrollment.studentId}/enrollments/${enrollment._id}/materials`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type,
          data: dataUrl.split(',')[1],
        }),
      });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.message || 'Không thể gửi tài liệu vào lớp.');
      const material = result.data?.material as ClassMaterial;
      setEnrollments((items) => items.map((item) => item._id === enrollment._id
        ? { ...item, materials: [...(item.materials || []), material] }
        : item));
      setMaterialFeedback((items) => ({ ...items, [enrollment._id]: { message: 'Đã gửi tài liệu vào lớp.', error: '' } }));
    } catch (error) {
      setMaterialFeedback((items) => ({
        ...items,
        [enrollment._id]: {
          message: '',
          error: error instanceof Error ? error.message : 'Không thể gửi tài liệu vào lớp.',
        },
      }));
    } finally {
      setUploadingMaterialId('');
    }
  };

  const handleDownloadClassMaterial = async (enrollment: TutorEnrollment, material: ClassMaterial) => {
    try {
      const response = await fetch(`https://web-prj-2eg8.onrender.com/api/auth/students/${enrollment.studentId}/enrollments/${enrollment._id}/materials/${material._id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      if (!response.ok) {
        const result = await readApiResponse(response);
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
      setMaterialFeedback((items) => ({
        ...items,
        [enrollment._id]: {
          message: '',
          error: error instanceof Error ? error.message : 'Không thể tải tài liệu.',
        },
      }));
    }
  };

  const handleEnrollmentDecision = async (enrollment: TutorEnrollment, status: 'active' | 'rejected') => {
    if (status === 'rejected' && !window.confirm(`Từ chối yêu cầu học của ${enrollment.studentName}?`)) return;
    setProcessingId(enrollment._id);
    setRequestError('');
    setRequestMessage('');
    try {
      const response = await fetch(`https://web-prj-2eg8.onrender.com/api/auth/tutor/students/${enrollment.studentId}/enrollments/${enrollment._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ status }),
      });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.message || 'Không thể xử lý yêu cầu học');
      setEnrollments((current) => current.map((item) => item._id === enrollment._id ? { ...item, status } : item));
      setBookedSlotsRefreshKey((current) => current + 1);
      setRequestMessage(status === 'active'
        ? `Đã nhận học viên ${enrollment.studentName}.`
        : `Đã từ chối yêu cầu của ${enrollment.studentName}.`);
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'Không thể kết nối đến máy chủ');
    } finally {
      setProcessingId('');
    }
  };

  const handleCompleteLesson = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!reportEnrollment || !reportDate) return;
    setIsSubmittingReport(true);
    setReportError('');
    setReportMessage('');
    try {
      const response = await fetch(
        `https://web-prj-2eg8.onrender.com/api/auth/tutor/students/${reportEnrollment.studentId}/enrollments/${reportEnrollment._id}/sessions/${reportDate}/complete`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
          body: JSON.stringify({ rating: reportRating, feedback: reportFeedback.trim() }),
        }
      );
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.message || 'Không thể lưu đánh giá buổi học');
      setReportMessage(`Đã hoàn tất và đánh giá buổi học ngày ${reportDate}. Học viên sẽ nhận được thông báo.`);
      setReportEnrollment(null);
      setReportFeedback('');
      handleRefresh();
    } catch (error) {
      setReportError(error instanceof Error ? error.message : 'Không thể kết nối đến máy chủ');
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const openLessonReport = (enrollment: TutorEnrollment, lessonDate?: string) => {
    const date = lessonDate ?? sessionDates[enrollment._id] ?? latestSessionDates[enrollment._id] ?? '';
    if (!date) return;
    setReportEnrollment(enrollment);
    setReportDate(date);
    setReportRating(5);
    setReportFeedback('');
    setReportError('');
  };

  const openScheduleLesson = (enrollment: TutorEnrollment, lessonDate: string) => {
    setSelectedScheduleLesson({ enrollment, lessonDate });
    setIsCancellationFormOpen(false);
    setCancelReason('');
    setSelectedQuickReason('');
    setMakeupSchedules(emptyMakeupSchedules());
    setCancelRequestError('');
    setCancelRequestSuccess(false);
    setCancelRequestMessage('');
  };

  const handleSubmitCancellationRequest = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedScheduleLesson) return;
    const reason = cancelReason.trim();
    if (!reason) {
      setCancelRequestError('Vui lòng nhập lý do xin hủy ca.');
      return;
    }
    if (reason.length > 500) {
      setCancelRequestError('Lý do xin hủy không được vượt quá 500 ký tự.');
      return;
    }
    const enteredSchedules = makeupSchedules.filter((schedule) => schedule.date || schedule.time);
    if (enteredSchedules.length < 1 || !makeupSchedules[0].date || !makeupSchedules[0].time) {
      setCancelRequestError('Vui lòng điền ít nhất một lịch học bù gồm cả ngày và giờ.');
      return;
    }
    if (enteredSchedules.some((schedule) => !schedule.date || !schedule.time)) {
      setCancelRequestError('Vui lòng điền đủ ngày và giờ cho mỗi lịch học bù đã chọn.');
      return;
    }
    const today = todayDateKeys[selectedScheduleLesson.enrollment._id] || getLocalDateKey(new Date());
    const latestProposalDate = addDaysToDateKey(today, 7);
    if (enteredSchedules.some((schedule) => schedule.date < today || schedule.date > latestProposalDate)) {
      setCancelRequestError('Các lịch học bù cần nằm trong 7 ngày tới.');
      return;
    }
    const scheduleKeys = enteredSchedules.map((schedule) => `${schedule.date}T${schedule.time}`);
    if (new Set(scheduleKeys).size !== scheduleKeys.length) {
      setCancelRequestError('Các lịch học bù không được trùng nhau.');
      return;
    }

    setIsSubmittingCancelRequest(true);
    setCancelRequestError('');
    try {
      const { enrollment, lessonDate } = selectedScheduleLesson;
      const response = await fetch(
        `https://web-prj-2eg8.onrender.com/api/auth/tutor/students/${enrollment.studentId}/enrollments/${enrollment._id}/sessions/${lessonDate}/cancellation-requests`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
          body: JSON.stringify({
            reason,
            proposedSchedules: enteredSchedules.map(({ date, time }) => ({ date, time })),
          }),
        },
      );
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.message || 'Không thể gửi yêu cầu hủy ca.');
      const cancellationRequest: LessonCancellationRequest = {
        _id: result.data._id,
        lessonDate,
        reason,
        proposedSchedules: result.data.proposedSchedules,
        status: result.data.status,
        submittedAt: result.data.submittedAt,
      };
      setEnrollments((current) => current.map((item) => item._id === enrollment._id
        ? { ...item, cancellationRequests: [...(item.cancellationRequests || []), cancellationRequest] }
        : item));
      setCancelRequestMessage(result.message || 'Yêu cầu đã được gửi đến giáo vụ.');
      setCancelRequestSuccess(true);
    } catch (error) {
      setCancelRequestError(error instanceof Error ? error.message : 'Không thể kết nối đến máy chủ.');
    } finally {
      setIsSubmittingCancelRequest(false);
    }
  };

  const renderEnrollmentCard = (enrollment: TutorEnrollment, isRequest = false) => {
    const sessionDate = sessionDates[enrollment._id] ?? latestSessionDates[enrollment._id] ?? '';
    const completedSession = enrollment.sessions?.find((session) => session.lessonDate === sessionDate && session.completedAt);
    const completedSessionCount = enrollment.sessions?.filter((session) => session.completedAt).length || 0;
    const isPendingApproval = isRequest || enrollment.status === 'pending';
    const isPaidActive = enrollment.status === 'active' && enrollment.paymentStatus === 'paid';
    const isPendingPaymentReview = enrollment.status === 'active' && enrollment.paymentStatus === 'pending_confirmation';
    const isAwaitingPayment = enrollment.status === 'active' && !isPaidActive;
    const badgeClass = isPendingApproval
      ? 'pending'
      : isAwaitingPayment
        ? 'waiting-payment'
        : 'active';
    const badgeLabel = isPendingApproval
      ? 'Chờ duyệt'
      : isPendingPaymentReview
        ? 'Chờ xác nhận học phí'
        : isAwaitingPayment
          ? 'Chờ thanh toán học phí'
          : 'Đang dạy';
    return (
      <article className="tutor-enrollment-card" key={enrollment._id}>
        <div className="tutor-enrollment-heading">
          <div className="tutor-student-avatar"><Users size={19}/></div>
          <div className="tutor-enrollment-student">
            <strong>{enrollment.studentName}</strong>
            <span>{enrollment.grade || enrollment.className || 'Khối lớp chưa cập nhật'}</span>
          </div>
          <span className={`tutor-status-badge ${badgeClass}`}>{badgeLabel}</span>
        </div>
        <div className="tutor-enrollment-details">
          <span><BookOpen size={15}/>{enrollment.subject}</span>
          <span><CalendarDays size={15}/>{getEnrollmentDaysLabel(enrollment) || 'Chưa xếp ngày'}</span>
          <span><Clock3 size={15}/>{enrollment.startTime || 'Chưa xếp giờ'}</span>
        </div>
        {(enrollment.startDate || enrollment.endDate) && (
          <p className="tutor-enrollment-period">Thời hạn: {enrollment.startDate || 'Chưa xác định'} – {enrollment.endDate || 'Chưa xác định'}</p>
        )}
        {(enrollment.feePerSession || enrollment.totalSessions || enrollment.tuitionFee) ? (
          <p className="tutor-enrollment-period">
            Học phí khóa: {enrollment.totalSessions || 0} buổi × {formatCurrency(enrollment.feePerSession || 0)} = {formatCurrency(enrollment.tuitionFee || 0)}
          </p>
        ) : null}
        {isPaidActive && enrollment.totalSessions ? (
          <p className="tutor-enrollment-period">Buổi đã hoàn thành: {completedSessionCount}/{enrollment.totalSessions}</p>
        ) : null}
        {isPendingApproval ? (
          <div className="tutor-request-actions">
            <button type="button" className="tutor-accept-button" disabled={processingId === enrollment._id} onClick={() => handleEnrollmentDecision(enrollment, 'active')}>
              <Check size={16}/> Nhận học viên
            </button>
            <button type="button" className="tutor-reject-button" disabled={processingId === enrollment._id} onClick={() => handleEnrollmentDecision(enrollment, 'rejected')}>
              <X size={16}/> Từ chối
            </button>
          </div>
        ) : isAwaitingPayment ? (
          <div className="tutor-payment-pending-note" role="status">
            {isPendingPaymentReview
              ? 'Học viên đã gửi xác nhận chuyển khoản, đang chờ trung tâm xác nhận học phí. Lịch dạy, đánh giá buổi học và tài liệu sẽ tự động mở sau khi xác nhận.'
              : 'Lớp đã được duyệt, đang chờ học viên thanh toán học phí. Lịch dạy, đánh giá buổi học và tài liệu sẽ tự động mở sau khi học phí được xác nhận.'}
          </div>
        ) : (
          <div className="tutor-session-report">
            <label htmlFor={`session-date-${enrollment._id}`}>Ngày buổi học</label>
            <input
              id={`session-date-${enrollment._id}`}
              type="date"
              min={enrollment.startDate || undefined}
              max={[enrollment.endDate, todayDateKeys[enrollment._id]].filter(Boolean).sort()[0] || undefined}
              value={sessionDate}
              onChange={(event) => setSessionDates((dates) => ({ ...dates, [enrollment._id]: event.target.value }))}
            />
            <span>Chọn ngày đúng với lịch {getEnrollmentDaysLabel(enrollment) || 'đã thỏa thuận'}.</span>
            {completedSession
              ? <div className="tutor-session-completed">Đã hoàn tất · {completedSession.rating ?? '-'}★{completedSession.feedback ? ` · ${completedSession.feedback}` : ''}</div>
              : <button
                  type="button"
                  className="tutor-review-button"
                  disabled={!sessionDate || !Number.isInteger(enrollment.dayOfWeek)}
                  onClick={() => openLessonReport(enrollment)}
                >
                  Đánh giá buổi học
                </button>}
          </div>
        )}
        {isPaidActive && enrollment.paymentStatus === 'paid' && enrollment.paymentRecipient === 'center' && (
          <p className="tutor-enrollment-period">
            {enrollment.tutorPayout
              ? `Trung tâm đã ghi nhận trả lương ${formatCurrency(enrollment.tutorPayout.amount)} · ${new Date(enrollment.tutorPayout.paidAt).toLocaleDateString('vi-VN')}`
              : 'Trung tâm chưa ghi nhận trả lương cho lớp này.'}
          </p>
        )}
        {isPaidActive && enrollment.paymentStatus === 'paid' && (
          <section className="tutor-class-materials">
            <header className="tutor-class-materials-heading">
              <div><FileText size={17}/><strong>Tài liệu lớp học</strong><span>{enrollment.materials?.length || 0}</span></div>
              <label className={`tutor-material-upload${uploadingMaterialId === enrollment._id ? ' uploading' : ''}`}>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.png,.jpg,.jpeg,.webp"
                  disabled={Boolean(uploadingMaterialId)}
                  onChange={(event) => {
                    const file = event.currentTarget.files?.[0];
                    event.currentTarget.value = '';
                    if (file) void handleUploadClassMaterial(enrollment, file);
                  }}
                />
                <Upload size={14}/>{uploadingMaterialId === enrollment._id ? 'Đang gửi...' : 'Gửi tài liệu'}
              </label>
            </header>
            {enrollment.materials?.length ? (
              <div className="tutor-material-list">
                {enrollment.materials.map((material) => (
                  <div className="tutor-material-row" key={material._id}>
                    <FileText size={15}/>
                    <span><strong>{material.name}</strong><small>{formatFileSize(material.size)} · {new Date(material.uploadedAt).toLocaleDateString('vi-VN')}</small></span>
                    <button type="button" aria-label={`Tải ${material.name}`} onClick={() => void handleDownloadClassMaterial(enrollment, material)}><Download size={15}/></button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="tutor-material-empty">Chưa có tài liệu. Gửi tài liệu để học viên trong lớp tải về.</p>
            )}
            <small className="tutor-material-note">PDF, Word, PowerPoint, Excel, văn bản hoặc ảnh · tối đa 2 MB mỗi tệp.</small>
            {materialFeedback[enrollment._id]?.message && <p className="tutor-material-feedback success" role="status">{materialFeedback[enrollment._id].message}</p>}
            {materialFeedback[enrollment._id]?.error && <p className="tutor-material-feedback error" role="alert">{materialFeedback[enrollment._id].error}</p>}
          </section>
        )}
      </article>
    );
  };

  const visibleSlots = timeSlots.filter(({ minutes }) => {
    if (timeRange === 'morning') return minutes >= 6 * 60 && minutes < 12 * 60;
    if (timeRange === 'afternoon') return minutes >= 12 * 60 && minutes < 18 * 60;
    if (timeRange === 'evening') return minutes >= 18 * 60;
    return true;
  });
  const scheduleEvents = activeEnrollments.flatMap((enrollment) => {
    const slotIndex = visibleSlots.findIndex((slot) => slot.time === enrollment.startTime);
    if (slotIndex < 0) return [];
    const scheduledDays = enrollment.daysOfWeek?.length ? enrollment.daysOfWeek : [enrollment.dayOfWeek];
    return week.days.flatMap((day, dayIndex) => scheduledDays.includes(day.day)
      && (!enrollment.startDate || day.key >= enrollment.startDate)
      && (!enrollment.endDate || day.key <= enrollment.endDate)
      ? [{ enrollment, dayIndex, slotIndex, durationRows: Math.min(Math.max(1, Math.ceil((enrollment.durationMinutes || 90) / 30)), visibleSlots.length - slotIndex) }]
      : []);
  });
  const selectedScheduleSession = selectedScheduleLesson?.enrollment.sessions?.find(
    (session) => session.lessonDate === selectedScheduleLesson.lessonDate,
  );
  const selectedScheduleIsFuture = Boolean(selectedScheduleLesson
    && selectedScheduleLesson.lessonDate > (todayDateKeys[selectedScheduleLesson.enrollment._id] || getLocalDateKey(new Date())));
  const selectedScheduleIsPast = Boolean(selectedScheduleLesson
    && selectedScheduleLesson.lessonDate < (todayDateKeys[selectedScheduleLesson.enrollment._id] || getLocalDateKey(new Date())));
  const selectedPendingCancellation = selectedScheduleLesson?.enrollment.cancellationRequests?.find(
    (request) => request.lessonDate === selectedScheduleLesson.lessonDate && request.status === 'pending',
  );
  const cancellationProposalStartDate = selectedScheduleLesson
    ? todayDateKeys[selectedScheduleLesson.enrollment._id] || getLocalDateKey(new Date())
    : '';
  const cancellationProposalEndDate = cancellationProposalStartDate
    ? addDaysToDateKey(cancellationProposalStartDate, 7)
    : '';
  const selectedCompletedSessionCount = selectedScheduleLesson?.enrollment.sessions?.filter((session) => session.completedAt).length || 0;
  const selectedTotalSessions = selectedScheduleLesson?.enrollment.totalSessions || 0;
  const selectedScheduleProgress = selectedTotalSessions
    ? Math.min(100, Math.round((selectedCompletedSessionCount / selectedTotalSessions) * 100))
    : 0;
  const nextScheduledEnrollment = activeEnrollments
    .map((enrollment) => ({ enrollment, dateKey: getNextScheduledDate(enrollment, scheduleNow) }))
    .filter((item) => item.dateKey)
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey)
      || (a.enrollment.startTime || '').localeCompare(b.enrollment.startTime || ''))[0];

  const navigation = [
    { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
    { id: 'schedule', label: 'Lịch dạy', icon: CalendarDays },
    { id: 'classes', label: 'Quản lý lớp', icon: BookOpen },
    { id: 'requests', label: 'Yêu cầu học', icon: Target },
    { id: 'history', label: 'Lịch sử dạy', icon: History },
    { id: 'profile', label: 'Hồ sơ', icon: Users },
  ];

  return (
    <div className="student-dashboard tutor-dashboard">
      <AppSidebar
        items={navigation.map(({ id, label, icon }) => ({
          id,
          label,
          icon,
          badge: id === 'requests' ? pendingEnrollments.length : undefined,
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
            <div><strong>NHB Education</strong><span>Không gian gia sư</span></div>
          </div>
          <div className="tutor-topbar-user">
            <ThemeSwitch />
            <span>{profile.fullName || 'Gia sư'}</span>
            <div className="tutor-topbar-avatar">{profile.avatar ? <img src={avatarUrl(profile.avatar)} alt="Ảnh đại diện"/> : <GraduationCap size={17}/>}</div>
          </div>
        </header>

        <main className="tutor-main">
          {loading && <div className="tutor-feedback" role="status">Đang tải bảng điều khiển gia sư...</div>}
          {!loading && loadError && (
            <div className="tutor-feedback tutor-feedback-error" role="alert">
              <p>{loadError}</p>
              <button type="button" onClick={handleRefresh}>Thử tải lại</button>
            </div>
          )}

          {!loading && !loadError && activeTab === 'overview' && (
            <>
              <div className="tutor-page-title-row">
                <div><h1>Xin chào, {profile.fullName || 'gia sư'}!</h1></div>
                <button type="button" className="tutor-refresh-button" onClick={handleRefresh}><RefreshCw size={15}/> Làm mới</button>
              </div>

              <section className="tutor-open-classes">
                <header className="tutor-open-classes-heading">
                  <div className="tutor-section-title">
                    <span className="tutor-target-icon"><Target size={19}/></span>
                    <div><h2>Yêu cầu học mới</h2></div>
                  </div>
                  <button type="button" className="tutor-outline-button" onClick={() => setActiveTab('requests')}><Users size={15}/> Xem tất cả</button>
                </header>
                <div className="tutor-open-summary">
                  <span><i className="tutor-dot red"/> <strong>{pendingEnrollments.length}</strong> yêu cầu đang chờ</span>
                  <span><i className="tutor-dot amber"/> <strong>{awaitingPaymentEnrollments.length}</strong> lớp chờ học phí</span>
                  <span><i className="tutor-dot blue"/> <strong>{activeEnrollments.length}</strong> lớp đang dạy</span>
                  <button type="button" onClick={handleRefresh}><RefreshCw size={13}/> Làm mới danh sách</button>
                </div>
                {requestMessage && <p className="tutor-feedback tutor-feedback-success" role="status">{requestMessage}</p>}
                {requestError && <p className="tutor-feedback tutor-feedback-error" role="alert">{requestError}</p>}
                {pendingEnrollments.length === 0
                  ? <div className="tutor-open-empty"><span><Target size={22}/></span><strong>Chưa có yêu cầu học mới</strong><p>Khi học viên đăng ký lớp với bạn, yêu cầu sẽ xuất hiện tại đây.</p></div>
                  : <div className="tutor-request-list">{pendingEnrollments.slice(0, 3).map((item) => renderEnrollmentCard(item, true))}</div>}
              </section>

              {awaitingPaymentEnrollments.length > 0 && (
                <section className="tutor-open-classes">
                  <header className="tutor-open-classes-heading">
                    <div className="tutor-section-title">
                      <span className="tutor-target-icon"><BookOpen size={19}/></span>
                      <div><h2>Lớp chờ thanh toán học phí</h2></div>
                    </div>
                    <button type="button" className="tutor-outline-button" onClick={() => setActiveTab('classes')}><BookOpen size={15}/> Xem tất cả</button>
                  </header>
                  <div className="tutor-request-list">{awaitingPaymentEnrollments.slice(0, 3).map((item) => renderEnrollmentCard(item))}</div>
                </section>
              )}

              <section className="tutor-overview-stats">
                <article><span className="tutor-stat-icon"><BookOpen size={18}/></span><div><strong>{managedEnrollments.length}</strong><span>Lớp đang quản lý</span></div></article>
                <article><span className="tutor-stat-icon"><Users size={18}/></span><div><strong>{uniqueStudentCount}</strong><span>Học viên</span></div></article>
                <article><span className="tutor-stat-icon"><Clock3 size={18}/></span><div><strong>{historyItems.length}</strong><span>Buổi đã hoàn thành</span></div></article>
              </section>
            </>
          )}

          {!loading && !loadError && activeTab === 'schedule' && (
            <>
              <section className="tutor-blue-banner">
                <span className="tutor-blue-banner-icon"><CalendarDays size={20}/></span>
                <div><h1>Lịch dạy của tôi</h1><p>Bảng theo dõi các buổi học, mở rộng chi tiết phòng học và điểm danh nhanh chóng.</p></div>
              </section>
              <section className="tutor-calendar-toolbar">
                <div className="tutor-calendar-filters">
                  <label className="tutor-select-wrap"><span className="sr-only">Lọc khung giờ</span>
                    <select value={timeRange} onChange={(event) => setTimeRange(event.target.value)}>
                      <option value="all">Ca: 24h</option>
                      <option value="morning">Buổi sáng · 06–12h</option>
                      <option value="afternoon">Buổi chiều · 12–18h</option>
                      <option value="evening">Buổi tối · 18–24h</option>
                    </select>
                  </label>
                </div>
                <div className="tutor-week-controls">
                  <button type="button" onClick={() => handleWeekChange(-1)}>Tuần trước</button>
                  <button type="button" onClick={() => { setWeekOffset(0); setWeek(buildWeek(0)); }}>Tuần này</button>
                  <button type="button" onClick={() => handleWeekChange(1)}>Tuần sau</button>
                </div>
                <div className="tutor-week-label"><button type="button" aria-label="Tuần trước" onClick={() => handleWeekChange(-1)}><ChevronLeft size={17}/></button><strong>{week.rangeLabel}</strong><button type="button" aria-label="Tuần sau" onClick={() => handleWeekChange(1)}><ChevronRight size={17}/></button></div>
              </section>
              <section className="tutor-calendar-card">
                {activeEnrollments.length === 0
                  ? (
                    <div className="tutor-open-empty">
                      <span><CalendarDays size={22}/></span>
                      <strong>{awaitingPaymentEnrollments.length > 0 || pendingEnrollments.length > 0 ? 'Chưa có lớp đủ điều kiện mở lịch dạy' : 'Chưa có buổi dạy nào'}</strong>
                      <p>
                        {awaitingPaymentEnrollments.length > 0 || pendingEnrollments.length > 0
                          ? `Bạn hiện có ${awaitingPaymentEnrollments.length} lớp chờ học phí và ${pendingEnrollments.length} yêu cầu chờ duyệt. Lịch dạy sẽ hiển thị ngay khi học phí được xác nhận.`
                          : 'Lịch sẽ được cập nhật khi bạn nhận lớp và học phí được xác nhận.'}
                      </p>
                    </div>
                  )
                  : scheduleEvents.length === 0
                    ? (
                      <div className="tutor-open-empty tutor-schedule-empty">
                        <span><CalendarDays size={22}/></span>
                        <strong>Không có buổi dạy trong tuần đang xem</strong>
                        {nextScheduledEnrollment
                          ? (
                            <>
                              <p>
                                Lớp đã được xác nhận. Buổi tiếp theo là {new Date(`${nextScheduledEnrollment.dateKey}T12:00:00`).toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })} lúc {nextScheduledEnrollment.enrollment.startTime}.
                              </p>
                              <button
                                type="button"
                                className="tutor-outline-button"
                                onClick={() => {
                                  const nextWeekOffset = getWeekOffsetForDate(nextScheduledEnrollment.dateKey);
                                  setWeekOffset(nextWeekOffset);
                                  setWeek(buildWeek(nextWeekOffset));
                                  setTimeRange('all');
                                }}
                              >
                                Xem tuần có buổi dạy
                              </button>
                            </>
                          )
                          : <p>Các lớp đã nhận chưa có buổi học sắp tới trong thời hạn đăng ký hoặc chưa đủ thông tin lịch.</p>}
                      </div>
                    )
                  : (
                    <div className="tutor-calendar-scroll">
                      <div
                        className="tutor-calendar-grid"
                        style={{
                          gridTemplateColumns: '72px repeat(7, minmax(126px, 1fr))',
                          gridTemplateRows: `48px repeat(${visibleSlots.length}, 34px)`,
                        }}
                      >
                        <div className="tutor-calendar-corner">GIỜ</div>
                        {week.days.map((day) => (
                          <div className="tutor-calendar-day-heading" key={day.key}>
                            <strong>{day.date}</strong><span>{day.label.toLocaleUpperCase('vi-VN')}</span>
                          </div>
                        ))}
                        {visibleSlots.map((slot, index) => (
                          <React.Fragment key={slot.time}>
                            <div className="tutor-calendar-time" style={{ gridColumn: 1, gridRow: index + 2 }}>{slot.time}</div>
                            {week.days.map((day, dayIndex) => (
                              <div className="tutor-calendar-cell" key={`${day.key}-${slot.time}`} style={{ gridColumn: dayIndex + 2, gridRow: index + 2 }}>–</div>
                            ))}
                          </React.Fragment>
                        ))}
                        {scheduleEvents.map(({ enrollment, dayIndex, slotIndex, durationRows }) => (
                          <button
                            type="button"
                            className="tutor-calendar-event"
                            key={`${enrollment._id}-${week.days[dayIndex].key}`}
                            style={{ gridColumn: dayIndex + 2, gridRow: `${slotIndex + 2} / span ${durationRows}` }}
                            aria-label={`Xem buổi học ${enrollment.subject} với học viên ${enrollment.studentName}, ${week.days[dayIndex].label} ${week.days[dayIndex].date}`}
                            onClick={() => openScheduleLesson(enrollment, week.days[dayIndex].key)}
                          >
                            <strong>{enrollment.startTime} · {enrollment.subject}</strong>
                            <span>{enrollment.studentName}</span>
                            <small>{enrollment.className} · {enrollment.durationMinutes || 90} phút</small>
                            {enrollment.meetingLink
                              ? <small className="tutor-calendar-room-link">Có phòng học trực tuyến ↗</small>
                              : <small className="tutor-calendar-room-missing">Chưa có link phòng học</small>}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
              </section>
              {activeEnrollments.some((item) => !Number.isInteger(item.dayOfWeek) || !item.startTime) && (
                <section className="tutor-section-card">
                  <header className="tutor-section-heading"><div><span className="tutor-section-kicker">CHƯA XẾP LỊCH</span><h2>Lớp chưa có lịch đầy đủ</h2></div></header>
                  <div className="tutor-request-list">{activeEnrollments.filter((item) => !Number.isInteger(item.dayOfWeek) || !item.startTime).map((item) => renderEnrollmentCard(item))}</div>
                </section>
              )}

              <section className="tutor-section-card tutor-availability-card">
                <header className="tutor-section-heading">
                  <div>
                    <span className="tutor-section-kicker">LỊCH RẢNH TRONG TUẦN</span>
                    <h2>Cài đặt khung giờ nhận dạy</h2>
                    <p>Đánh dấu các ca bạn đã bận. Các ô trống (—) sẽ hiển thị là lịch rảnh cho học viên.</p>
                  </div>
                </header>
                <div className="tutor-availability-legend" aria-label="Chú thích trạng thái ô lịch">
                  <span className="legend-empty">— : Đang rảnh</span>
                  <span className="legend-free">Có lịch : Tự đánh dấu bận</span>
                  <span className="legend-booked">Có lịch : Đã có lớp học viên</span>
                </div>
                {availabilityLoading ? (
                  <p className="tutor-feedback" role="status">Đang tải lịch rảnh…</p>
                ) : (
                  <AvailabilityGrid
                    className="tutor-availability-theme-blue"
                    busySlots={busySlots}
                    bookedSlots={bookedSlotsV2}
                    onChange={(next) => {
                      setBusySlots(next);
                      setAvailabilityMessage('');
                      setAvailabilityError('');
                    }}
                  />
                )}
                {availabilityError && <p className="tutor-feedback tutor-feedback-error" role="alert">{availabilityError}</p>}
                {availabilityMessage && <p className="tutor-feedback tutor-feedback-success" role="status">{availabilityMessage}</p>}
                <div className="tutor-availability-actions">
                  <button
                    type="button"
                    className="tutor-save-profile"
                    disabled={availabilityLoading || savingAvailability || !tutorProfileIdV2}
                    onClick={handleSaveAvailability}
                  >
                    <Save size={16} aria-hidden="true" />
                    {savingAvailability ? 'Đang lưu...' : 'Lưu lịch rảnh'}
                  </button>
                </div>
              </section>
            </>
          )}

          {!loading && !loadError && activeTab === 'requests' && (
            <>
              <section className="tutor-blue-banner">
                <span className="tutor-blue-banner-icon"><Target size={20}/></span>
                <div><h1>Yêu cầu học mới</h1><p>Xem thông tin lớp và chọn yêu cầu phù hợp với lịch giảng dạy của bạn.</p></div>
              </section>
              {requestMessage && <p className="tutor-feedback tutor-feedback-success" role="status">{requestMessage}</p>}
              {requestError && <p className="tutor-feedback tutor-feedback-error" role="alert">{requestError}</p>}
              <section className="tutor-section-card">
                <header className="tutor-section-heading">
                  <div><span className="tutor-section-kicker">KẾT NỐI HỌC VIÊN</span><h2>{pendingEnrollments.length} yêu cầu đang chờ</h2></div>
                  <button type="button" className="tutor-refresh-button" onClick={handleRefresh}><RefreshCw size={15}/> Làm mới</button>
                </header>
                <label className="tutor-search-box"><Search size={16}/><input value={requestSearch} onChange={(event) => setRequestSearch(event.target.value)} placeholder="Tìm theo học viên, môn học hoặc lớp"/></label>
                {filteredRequests.length === 0
                  ? <div className="tutor-open-empty"><span><Search size={22}/></span><strong>{pendingEnrollments.length ? 'Không tìm thấy yêu cầu phù hợp' : 'Hiện chưa có yêu cầu đăng ký'}</strong><p>{pendingEnrollments.length ? 'Thử từ khóa khác để tìm yêu cầu học.' : 'Yêu cầu mới từ học viên sẽ được hiển thị tại đây.'}</p></div>
                  : <div className="tutor-request-list">{filteredRequests.map((item) => renderEnrollmentCard(item, true))}</div>}
              </section>
            </>
          )}

          {!loading && !loadError && activeTab === 'classes' && (
            <>
              <section className="tutor-blue-banner">
                <span className="tutor-blue-banner-icon"><BookOpen size={20}/></span>
                <div><h1>Quản lý lớp học</h1><p>Theo dõi học viên, lịch dạy, tiến độ và tài liệu của từng lớp.</p></div>
              </section>
              {reportMessage && <p className="tutor-feedback tutor-feedback-success" role="status">{reportMessage}</p>}
              <section className="tutor-section-card">
                <header className="tutor-section-heading">
                  <div>
                    <span className="tutor-section-kicker">QUẢN LÝ LỚP HỌC</span>
                    <h2>{managedEnrollments.length} lớp học</h2>
                    <p>{activeEnrollments.length} đang dạy · {awaitingPaymentEnrollments.length} chờ học phí · {pendingEnrollments.length} chờ duyệt</p>
                  </div>
                  <button type="button" className="tutor-refresh-button" onClick={handleRefresh}><RefreshCw size={15}/> Làm mới</button>
                </header>
                {managedEnrollments.length === 0
                  ? <div className="tutor-open-empty"><span><BookOpen size={22}/></span><strong>Bạn chưa có lớp nào</strong><p>Các lớp học viên đăng ký hoặc đang chờ xác nhận học phí sẽ xuất hiện tại đây.</p></div>
                  : <div className="tutor-request-list">{managedEnrollments.map((item) => renderEnrollmentCard(item))}</div>}
              </section>
            </>
          )}

          {!loading && !loadError && activeTab === 'history' && (
            <>
              <section className="tutor-blue-banner">
                <span className="tutor-blue-banner-icon"><History size={20}/></span>
                <div><h1>Lịch sử buổi dạy</h1><p>Xem lại buổi học đã hoàn tất và theo dõi thời lượng giảng dạy.</p></div>
              </section>
              <div className="tutor-history-toolbar">
                <div className="tutor-month-controls">
                  <button type="button" aria-label="Tháng trước" onClick={() => handleMonthChange(-1)}><ChevronLeft size={17}/></button>
                  <input aria-label="Chọn tháng" type="month" value={historyMonth} onChange={(event) => setHistoryMonth(event.target.value)}/>
                  <button type="button" aria-label="Tháng sau" onClick={() => handleMonthChange(1)}><ChevronRight size={17}/></button>
                </div>
                <div className="tutor-history-toolbar-actions">
                  {historyEnrollmentId && <span className="tutor-history-filter-label">{historyFilterEnrollment?.className || historyFilterEnrollment?.subject || 'Lớp đã chọn'}</span>}
                  {historyEnrollmentId && <button type="button" onClick={() => setHistoryEnrollmentId('')}>Xem tất cả lớp</button>}
                  <span>{monthHistory.length} buổi trong lịch sử</span>
                </div>
              </div>
              <section className="tutor-history-stats">
                <article><strong>{monthHistory.length}</strong><span>Buổi đã dạy</span></article>
                <article><strong>{historyMinutes.toLocaleString('vi-VN')}’</strong><span>Tổng số phút</span></article>
                <article className="tutor-income-stat"><strong>{formatCurrency(historyEstimate)}</strong><span>Ước tính theo học phí hồ sơ</span></article>
              </section>
              {historyEstimate > 0 && <p className="tutor-estimate-note">Khoản thu nhập trên chỉ là ước tính theo mức học phí hồ sơ và thời lượng lớp, chưa phải dữ liệu thanh toán/đối soát.</p>}
              <section className="tutor-history-list">
                {monthHistory.length === 0
                  ? <div className="tutor-open-empty"><span><History size={22}/></span><strong>Chưa có buổi dạy hoàn thành trong tháng này</strong><p>Sau khi gia sư hoàn tất và đánh giá buổi học, lịch sử sẽ xuất hiện ở đây.</p></div>
                  : monthHistory.map(({ enrollment, session }) => {
                    const minutes = enrollment.durationMinutes || 90;
                    const estimatedPay = enrollment.feePerSession || profile.pricePerSession || 0;
                    return (
                      <article className="tutor-history-item" key={`${enrollment._id}-${session.lessonDate}`}>
                        <div className="tutor-history-date"><span>{session.lessonDate.slice(8, 10)}</span><small>{session.lessonDate.slice(5, 7)}/{session.lessonDate.slice(0, 4)}</small></div>
                        <div className="tutor-history-info"><strong>{enrollment.studentName}</strong><span>{enrollment.className} · {minutes} phút</span><small>{enrollment.subject}</small></div>
                        <div className="tutor-history-rating"><Star size={14} fill="currentColor"/><span>{session.rating ?? '—'}</span></div>
                        <div className="tutor-history-pay">{estimatedPay > 0 ? formatCurrency(estimatedPay) : 'Chưa có học phí'}</div>
                        <span className="tutor-history-status"><BadgeCheck size={15}/> Đã hoàn tất</span>
                      </article>
                    );
                  })}
              </section>
            </>
          )}

          {showTutorProfileV2 && !loading && !loadError && (activeTab === 'profile' || profileDirty) && (
            <div hidden={activeTab !== 'profile'}>
              <TutorProfileTab
                onProfileUpdated={handleProfileUpdatedV2}
                onDirtyChange={setProfileDirty}
              />
            </div>
          )}

          {pendingTab && (
            <ConfirmDialog
              title="Thay đổi chưa lưu"
              message="Bạn có thay đổi chưa lưu trong hồ sơ. Rời tab và bỏ thay đổi?"
              confirmText="Rời tab"
              onCancel={() => setPendingTab(null)}
              onConfirm={() => {
                const target = pendingTab;
                setPendingTab(null);
                setProfileDirty(false);
                prevTabRef.current = target;
                setActiveTab(target);
              }}
            />
          )}

          {!showTutorProfileV2 && (<>
          {!loading && !loadError && activeTab === 'profile' && (
            <div className="tutor-profile-page">
              <section className="tutor-profile-summary">
                <div className="tutor-profile-cover"/>
                <div className="tutor-profile-summary-content">
                  <div className="tutor-profile-avatar">{profile.avatar ? <img src={avatarUrl(profile.avatar)} alt={`Ảnh đại diện ${profile.fullName}`}/> : <span>{profile.fullName.split(' ').map((part) => part[0]).slice(-2).join('').toLocaleUpperCase() || 'T'}</span>}</div>
                  <div className="tutor-profile-identity">
                    <span className="tutor-profile-kicker">HỒ SƠ GIA SƯ</span>
                    <h1>{profile.fullName || 'Tên gia sư'}</h1>
                    <span className="tutor-profile-login">Tài khoản · {profile.email || 'Chưa có email'}</span>
                    {profile.title && <span className="tutor-profile-title">{profile.title}</span>}
                  </div>
                  <div className="tutor-profile-completion"><strong>{profileCompletion}%</strong><span>Hoàn thiện hồ sơ</span><div><i style={{ width: `${profileCompletion}%` }}/></div></div>
                </div>
                {profile.bio && <p className="tutor-profile-bio">{profile.bio}</p>}
                {profile.subjectsTaught.length > 0 && <div className="tutor-profile-subjects">{profile.subjectsTaught.map((subject) => <span key={subject}>{subject}</span>)}</div>}
              </section>

              {profileCompletion === 100
                ? <div className="tutor-profile-alert complete"><BadgeCheck size={18}/><div><strong>Hồ sơ đã đầy đủ</strong><span>Thông tin cơ bản và môn giảng dạy của bạn đã được cập nhật.</span></div></div>
                : <div className="tutor-profile-alert"><Award size={18}/><div><strong>Hồ sơ còn thiếu thông tin</strong><span>Cập nhật thông tin cá nhân và môn dạy.</span></div></div>}

              {profileError && <p className="tutor-feedback tutor-feedback-error" role="alert">{profileError}</p>}
              {isProfileSaved && <p className="tutor-feedback tutor-feedback-success" role="status">Đã lưu hồ sơ gia sư.</p>}
              <form onSubmit={handleSaveProfile} className="tutor-profile-form">
                <section className="tutor-profile-section">
                  <header><span className="tutor-profile-section-icon"><Users size={17}/></span><div><h2>Thông tin cá nhân</h2><p>Thông tin hiển thị với học viên khi tìm gia sư.</p></div></header>
                  <div className="tutor-profile-fields">
                    <label className="tutor-field-wide">Họ và tên<input type="text" value={profile.fullName} onChange={(event) => setProfile({ ...profile, fullName: event.target.value })} required/></label>
                    <label>Tên đăng nhập / Email<input type="email" value={profile.email} disabled/></label>
                    <label>Số điện thoại<input type="tel" value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} placeholder="Nhập số điện thoại"/></label>
                    <label>Giới tính<select value={profile.gender} onChange={(event) => setProfile({ ...profile, gender: event.target.value })}><option value="">Chọn giới tính</option><option value="Nam">Nam</option><option value="Nữ">Nữ</option><option value="Khác">Khác</option></select></label>
                    <label>Năm sinh<input type="number" min="1940" max={maxTutorBirthYear} value={profile.birthYear ?? ''} onChange={(event) => setProfile({ ...profile, birthYear: event.target.value ? Number(event.target.value) : null })} placeholder="Ví dụ: 2000"/></label>
                    <label className="tutor-field-wide">Chức danh<input type="text" value={profile.title} onChange={(event) => setProfile({ ...profile, title: event.target.value })} placeholder="Ví dụ: Gia sư Toán - Lý"/></label>
                  </div>
                </section>

                <section className="tutor-profile-section">
                  <header><span className="tutor-profile-section-icon"><MapPin size={17}/></span><div><h2>Khu vực sinh sống</h2><p>Giúp học viên tìm gia sư phù hợp với vị trí.</p></div></header>
                  <div className="tutor-profile-fields">
                    <fieldset className="tutor-region-field tutor-field-wide"><legend>Khu vực</legend><div>{regions.map((region) => <button type="button" key={region} className={profile.region === region ? 'selected' : ''} onClick={() => setProfile({ ...profile, region })}>{region}</button>)}</div></fieldset>
                    <label className="tutor-field-wide">Tỉnh / Thành phố<input type="text" value={profile.city} onChange={(event) => setProfile({ ...profile, city: event.target.value })} placeholder="Ví dụ: Hà Nội"/></label>
                  </div>
                </section>

                <section className="tutor-profile-section">
                  <header><span className="tutor-profile-section-icon"><GraduationCap size={17}/></span><div><h2>Học vấn &amp; chuyên môn</h2><p>Chia sẻ nền tảng học tập và kinh nghiệm chuyên môn.</p></div></header>
                  <div className="tutor-profile-fields">
                    <label>Học vị / Học hàm<select value={profile.educationLevel} onChange={(event) => setProfile({ ...profile, educationLevel: event.target.value })}><option value="">Chọn học vị</option>{educationLevels.map((level) => <option key={level} value={level}>{level}</option>)}</select></label>
                    <label>Trường học<input type="text" value={profile.institution} onChange={(event) => setProfile({ ...profile, institution: event.target.value })} placeholder="Tên trường / đơn vị"/></label>
                    <label className="tutor-field-wide">Chuyên ngành<input type="text" value={profile.major} onChange={(event) => setProfile({ ...profile, major: event.target.value })} placeholder="Ví dụ: Công nghệ thông tin"/></label>
                  </div>
                </section>

                <section className="tutor-profile-section">
                  <header><span className="tutor-profile-section-icon"><BookOpen size={17}/></span><div><h2>Lĩnh vực &amp; môn học giảng dạy</h2><p>Chọn các môn phù hợp với kinh nghiệm chuyên môn của bạn.</p></div></header>
                  <div className="tutor-subject-picker">
                    {teachingSubjectGroups.map((group) => (
                      <fieldset className="tutor-subject-group" key={group.title}>
                        <legend>{group.title}</legend>
                        <div>{group.subjects.map((subject) => (
                          <label key={subject}>
                            <input type="checkbox" checked={selectedTeachingSubjects.includes(subject)} onChange={(event) => toggleTeachingSubject(subject, event.target.checked)}/>
                            <span>{subject}</span>
                          </label>
                        ))}</div>
                      </fieldset>
                    ))}
                    <label className="tutor-custom-subjects">Môn khác (cách nhau bằng dấu phẩy)<input type="text" value={customTeachingSubjects.join(', ')} onChange={(event) => updateCustomSubjects(event.target.value)} placeholder="Ví dụ: Kỹ năng thuyết trình, Lập trình"/></label>
                  </div>
                </section>

                <button type="submit" className="tutor-save-profile" disabled={isSaving}><Save size={16}/>{isSaving ? 'Đang lưu...' : 'Lưu hồ sơ gia sư'}</button>
              </form>
            </div>
          )}
          </>)}

          {selectedScheduleLesson && (
            <div
              className="tutor-modal-backdrop"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) setSelectedScheduleLesson(null);
              }}
            >
              <section className="tutor-lesson-modal" role="dialog" aria-modal="true" aria-labelledby="tutor-lesson-title">
                <header className={`tutor-lesson-modal-header${isCancellationFormOpen ? ' is-cancellation-header' : ''}`}>
                  <div className={isCancellationFormOpen ? 'is-cancellation' : ''}>
                    {isCancellationFormOpen ? <X size={18}/> : <CalendarDays size={18}/>}
                    <h2 id="tutor-lesson-title">{cancelRequestSuccess ? 'Đã gửi yêu cầu hủy' : isCancellationFormOpen ? 'Yêu cầu hủy lớp' : 'Thông tin lớp học'}</h2>
                  </div>
                  <button type="button" className="tutor-report-close" aria-label="Đóng" onClick={() => setSelectedScheduleLesson(null)}><X size={18}/></button>
                </header>
                <div className={`tutor-lesson-modal-content${isCancellationFormOpen ? ' is-cancellation-content' : ''}`}>
                  {isCancellationFormOpen
                    ? cancelRequestSuccess
                      ? (
                        <div className="tutor-cancellation-success">
                          <span><Check size={22}/></span>
                          <h3>Yêu cầu đã được gửi</h3>
                          <p>{cancelRequestMessage} Ca học vẫn nằm trên lịch và bạn cần tiếp tục dạy nếu yêu cầu chưa được duyệt.</p>
                        </div>
                      )
                      : (
                        <form id="tutor-cancellation-form" className="tutor-cancellation-form" onSubmit={handleSubmitCancellationRequest}>
                          <section className="tutor-cancellation-summary">
                            <span>CA XIN HỦY</span>
                            <strong>{selectedScheduleLesson.lessonDate} · {formatLessonTimeRange(selectedScheduleLesson.enrollment.startTime, selectedScheduleLesson.enrollment.durationMinutes || 90)} ({selectedScheduleLesson.enrollment.durationMinutes || 90} phút)</strong>
                            <small>{selectedScheduleLesson.enrollment.studentName} · {selectedScheduleLesson.enrollment.className}</small>
                          </section>
                          <section className="tutor-cancellation-reasons">
                            <span>Chọn nhanh lý do</span>
                            <div>
                              {quickCancellationReasons.map((reason) => (
                                <button
                                  type="button"
                                  key={reason}
                                  className={selectedQuickReason === reason ? 'selected' : ''}
                                  onClick={() => {
                                    setSelectedQuickReason(reason);
                                    setCancelReason(reason);
                                  }}
                                >
                                  {reason}
                                </button>
                              ))}
                            </div>
                          </section>
                          <label className="tutor-cancellation-reason-field">
                            Lý do xin hủy <b>*</b>
                            <textarea
                              required
                              maxLength={500}
                              rows={4}
                              value={cancelReason}
                              onChange={(event) => {
                                setCancelReason(event.target.value);
                                if (event.target.value !== selectedQuickReason) setSelectedQuickReason('');
                              }}
                              placeholder="Ví dụ: Hôm đó em bận việc gia đình, xin nghỉ ca này."
                            />
                            <small>{cancelReason.length}/500</small>
                          </label>
                          <section className="tutor-cancellation-proposals">
                            <header>
                              <span><CalendarDays size={17}/></span>
                              <div><strong>Đề xuất lịch học bù <b>*</b></strong><small>Bắt buộc ít nhất 1 lịch, tối đa 3 lịch trong 7 ngày tới. Giáo vụ sẽ xác nhận lịch phù hợp.</small></div>
                            </header>
                            {makeupSchedules.map((schedule, index) => (
                              <fieldset key={index}>
                                <legend>LỊCH {index + 1} {index === 0 ? '*' : <small>(không bắt buộc)</small>}</legend>
                                <label>
                                  Ngày
                                  <input
                                    type="date"
                                    min={cancellationProposalStartDate}
                                    max={cancellationProposalEndDate}
                                    required={index === 0}
                                    value={schedule.date}
                                    onChange={(event) => setMakeupSchedules((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, date: event.target.value } : item))}
                                  />
                                </label>
                                <label>
                                  Giờ
                                  <input
                                    type="time"
                                    required={index === 0}
                                    value={schedule.time}
                                    onChange={(event) => setMakeupSchedules((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, time: event.target.value } : item))}
                                  />
                                </label>
                              </fieldset>
                            ))}
                          </section>
                          <p className="tutor-cancellation-notice">Yêu cầu sẽ được gửi tới giáo vụ. Ca học vẫn nằm trong lịch và bạn vẫn cần dạy nếu yêu cầu chưa được duyệt.</p>
                          {cancelRequestError && <p className="tutor-cancellation-error" role="alert">{cancelRequestError}</p>}
                        </form>
                      )
                    : (
                      <>
                        <section className="tutor-lesson-time-card">
                          <div className="tutor-lesson-time-icon"><CalendarDays size={18}/></div>
                          <div>
                            <span>LỊCH BUỔI HỌC</span>
                            <strong>
                              {new Date(`${selectedScheduleLesson.lessonDate}T12:00:00`).toLocaleDateString('vi-VN', { weekday: 'long', year: 'numeric', month: '2-digit', day: '2-digit' })}
                              {' · Từ '}{formatLessonTimeRange(selectedScheduleLesson.enrollment.startTime, selectedScheduleLesson.enrollment.durationMinutes || 90)}
                              {` (${selectedScheduleLesson.enrollment.durationMinutes || 90} phút)`}
                            </strong>
                          </div>
                        </section>
                        <section className="tutor-lesson-student-card">
                          <div className="tutor-lesson-student-avatar"><GraduationCap size={21}/></div>
                          <div className="tutor-lesson-student-copy">
                            <span>HỌC VIÊN</span>
                            <strong>{selectedScheduleLesson.enrollment.studentName}</strong>
                            <small>{selectedScheduleLesson.enrollment.grade || 'Chưa cập nhật khối lớp'}</small>
                          </div>
                          <span className={`tutor-lesson-attendance${selectedScheduleSession?.completedAt ? ' is-complete' : ''}`}>
                            {selectedScheduleSession?.completedAt ? 'Đã ghi nhận' : 'Chưa điểm danh'}
                          </span>
                        </section>
                        <section className="tutor-lesson-course-card">
                          <header><BookOpen size={16}/><span>THÔNG TIN KHÓA HỌC</span></header>
                          <div className="tutor-lesson-course-grid">
                            <div><small>MÔN HỌC</small><strong>{selectedScheduleLesson.enrollment.subject || 'Chưa cập nhật'}</strong></div>
                            <div><small>MÃ LỚP</small><strong>{selectedScheduleLesson.enrollment.className || 'Chưa cập nhật'}</strong></div>
                            <div><small>THỜI HẠN</small><strong>{formatLessonDate(selectedScheduleLesson.enrollment.startDate)} → {formatLessonDate(selectedScheduleLesson.enrollment.endDate)}</strong></div>
                            <div><small>ĐĂNG KÝ</small><strong>{selectedScheduleLesson.enrollment.enrolledAt ? new Date(selectedScheduleLesson.enrollment.enrolledAt).toLocaleDateString('vi-VN') : 'Chưa cập nhật'}</strong></div>
                          </div>
                          <div className="tutor-lesson-progress">
                            <div><span>Tiến độ buổi học</span><strong>{selectedTotalSessions ? `${selectedCompletedSessionCount}/${selectedTotalSessions} buổi` : `${selectedCompletedSessionCount} buổi đã hoàn thành`}</strong></div>
                            {selectedTotalSessions > 0 && <div className="tutor-lesson-progress-track"><i style={{ width: `${selectedScheduleProgress}%` }}/></div>}
                          </div>
                          <div className="tutor-lesson-fee-row">
                            <span>{selectedScheduleLesson.enrollment.feePerSession ? `${formatCurrency(selectedScheduleLesson.enrollment.feePerSession)} / buổi` : 'Chưa cập nhật học phí'}</span>
                            <strong>{selectedScheduleLesson.enrollment.tuitionFee ? formatCurrency(selectedScheduleLesson.enrollment.tuitionFee) : 'Tổng học phí chưa cập nhật'}</strong>
                            <small className={`tutor-lesson-payment-status is-${selectedScheduleLesson.enrollment.paymentStatus || 'unpaid'}`}>
                              {selectedScheduleLesson.enrollment.paymentStatus === 'paid' ? 'Đã thanh toán' : selectedScheduleLesson.enrollment.paymentStatus === 'pending_confirmation' ? 'Chờ xác nhận' : 'Chưa thanh toán'}
                            </small>
                          </div>
                        </section>
                        <section className="tutor-lesson-links">
                          <span>TÀI NGUYÊN LỚP HỌC</span>
                          <div>
                            <span>Phòng học trực tuyến</span>
                            {selectedScheduleLesson.enrollment.meetingLink
                              ? <a href={selectedScheduleLesson.enrollment.meetingLink} target="_blank" rel="noreferrer">Mở phòng học ↗</a>
                              : <small>Gia sư chưa được cung cấp link phòng học</small>}
                          </div>
                          <div>
                            <span>Giáo trình môn học</span>
                            {selectedScheduleLesson.enrollment.curriculumLink
                              ? <a href={selectedScheduleLesson.enrollment.curriculumLink} target="_blank" rel="noreferrer">Xem giáo trình ↗</a>
                              : <small>Chưa có link giáo trình</small>}
                          </div>
                        </section>
                        <section className="tutor-lesson-materials">
                          <header><FileText size={16}/><span>TÀI LIỆU LỚP HỌC</span><small>{selectedScheduleLesson.enrollment.materials?.length || 0}</small></header>
                          {selectedScheduleLesson.enrollment.materials?.length
                            ? selectedScheduleLesson.enrollment.materials.map((material) => (
                              <div className="tutor-lesson-material-row" key={material._id}>
                                <FileText size={15}/>
                                <span><strong>{material.name}</strong><small>{formatFileSize(material.size)} · {new Date(material.uploadedAt).toLocaleDateString('vi-VN')}</small></span>
                              </div>
                            ))
                            : <p>Chưa có tài liệu nào được chia sẻ cho lớp.</p>}
                        </section>
                        {selectedScheduleSession?.completedAt && (
                          <p className="tutor-lesson-completed-note">
                            <Check size={15}/>
                            Đã ghi nhận hoàn thành lúc {new Date(selectedScheduleSession.completedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                            {selectedScheduleSession.rating ? ` · ${selectedScheduleSession.rating}/5 sao` : ''}
                          </p>
                        )}
                        {selectedPendingCancellation && (
                          <section className="tutor-cancellation-pending">
                            <strong>Đang chờ giáo vụ duyệt yêu cầu hủy ca</strong>
                            <span>Lý do: {selectedPendingCancellation.reason}</span>
                            <small>Lịch đề xuất: {selectedPendingCancellation.proposedSchedules.map(({ date, time }) => `${date} ${time}`).join(' · ')}</small>
                          </section>
                        )}
                      </>
                    )}
                </div>
                <footer className={`tutor-lesson-modal-footer${isCancellationFormOpen ? ' is-cancellation-footer' : ''}`}>
                  {isCancellationFormOpen
                    ? cancelRequestSuccess
                      ? <button type="button" className="tutor-lesson-close-button" onClick={() => setSelectedScheduleLesson(null)}>Đóng</button>
                      : (
                        <>
                          <button type="button" className="tutor-lesson-close-button" disabled={isSubmittingCancelRequest} onClick={() => setIsCancellationFormOpen(false)}>Quay lại</button>
                          <button type="submit" form="tutor-cancellation-form" className="tutor-cancellation-submit" disabled={isSubmittingCancelRequest}>
                            <CalendarDays size={15}/>{isSubmittingCancelRequest ? 'Đang gửi yêu cầu...' : 'Gửi yêu cầu hủy'}
                          </button>
                        </>
                      )
                    : (
                      <>
                        <button
                          type="button"
                          className="tutor-lesson-history-button"
                          onClick={() => {
                            setHistoryMonth(selectedScheduleLesson.lessonDate.slice(0, 7));
                            setHistoryEnrollmentId(selectedScheduleLesson.enrollment._id);
                            setActiveTab('history');
                            setSelectedScheduleLesson(null);
                          }}
                        >
                          <History size={15}/> Xem lịch sử học
                        </button>
                        {selectedScheduleSession?.completedAt
                          ? <span className="tutor-lesson-done-button"><Check size={15}/> Đã hoàn tất</span>
                          : (
                            <button
                              type="button"
                              className="tutor-lesson-attend-button"
                              disabled={selectedScheduleIsFuture}
                              onClick={() => {
                                openLessonReport(selectedScheduleLesson.enrollment, selectedScheduleLesson.lessonDate);
                                setSelectedScheduleLesson(null);
                              }}
                            >
                              <Check size={15}/>{selectedScheduleIsFuture ? 'Điểm danh sau buổi học' : 'Điểm danh ngay'}
                            </button>
                          )}
                        <button
                          type="button"
                          className="tutor-lesson-cancel-button"
                          disabled={Boolean(selectedPendingCancellation) || Boolean(selectedScheduleSession?.completedAt) || selectedScheduleIsPast}
                          onClick={() => {
                            setIsCancellationFormOpen(true);
                            setCancelReason('');
                            setSelectedQuickReason('');
                            setMakeupSchedules(emptyMakeupSchedules());
                            setCancelRequestError('');
                            setCancelRequestSuccess(false);
                          }}
                        >
                          <X size={15}/>{selectedPendingCancellation ? 'Đang chờ duyệt' : 'Yêu cầu hủy lớp'}
                        </button>
                        <button type="button" className="tutor-lesson-close-button" onClick={() => setSelectedScheduleLesson(null)}>Đóng</button>
                      </>
                    )}
                </footer>
              </section>
            </div>
          )}

          {reportMessage && <p className="tutor-feedback tutor-feedback-success" role="status">{reportMessage}</p>}
          {reportEnrollment && (
            <div className="tutor-modal-backdrop" onMouseDown={(event) => {
              if (event.target === event.currentTarget && !isSubmittingReport) setReportEnrollment(null);
            }}>
              <section className="tutor-report-modal" role="dialog" aria-modal="true" aria-labelledby="tutor-report-title">
                <button type="button" className="tutor-report-close" aria-label="Đóng" disabled={isSubmittingReport} onClick={() => setReportEnrollment(null)}><X size={18}/></button>
                <span className="tutor-section-kicker">HOÀN TẤT BUỔI HỌC</span>
                <h2 id="tutor-report-title">Đánh giá {reportEnrollment.studentName}</h2>
                <p>{reportEnrollment.subject} · {reportDate}</p>
                {reportError && <p className="tutor-feedback tutor-feedback-error" role="alert">{reportError}</p>}
                <form onSubmit={handleCompleteLesson}>
                  <label htmlFor="tutor-report-rating">Đánh giá buổi học</label>
                  <select id="tutor-report-rating" value={reportRating} onChange={(event) => setReportRating(Number(event.target.value))}>
                    <option value={5}>5 sao · Xuất sắc</option>
                    <option value={4}>4 sao · Tốt</option>
                    <option value={3}>3 sao · Đạt yêu cầu</option>
                    <option value={2}>2 sao · Cần cố gắng</option>
                    <option value={1}>1 sao · Cần cải thiện</option>
                  </select>
                  <label htmlFor="tutor-report-feedback">Nhận xét cho học viên (không bắt buộc)</label>
                  <textarea id="tutor-report-feedback" rows={4} maxLength={1000} value={reportFeedback} onChange={(event) => setReportFeedback(event.target.value)} placeholder="Nhập nhận xét về buổi học..."/>
                  <button type="submit" className="tutor-save-profile" disabled={isSubmittingReport}>
                    {isSubmittingReport ? 'Đang lưu...' : 'Xác nhận hoàn thành & gửi đánh giá'}
                  </button>
                </form>
              </section>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
