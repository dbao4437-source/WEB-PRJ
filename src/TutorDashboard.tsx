import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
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
  RefreshCw,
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
import AvailabilityGrid from './components/AvailabilityGrid.jsx';
import ConfirmDialog from './components/shared/ConfirmDialog.jsx';
import TutorProfileTab from './components/TutorProfileTab';
import type { MergedTutorProfile } from './components/TutorProfileTab';
import { updateAvailability } from './api/tutorApi.js';
import { useAuth } from './context/AuthContext.jsx';
import { avatarUrl } from './utils/avatarUrl.js';
import './TutorDashboard.css';

type LessonSession = {
  lessonDate: string;
  completedAt?: string | null;
  rating?: number;
  feedback?: string;
};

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

type AvailabilitySlot = {
  day: string;
  shift: string;
};

type TutorDashboardData = {
  profile: TutorProfile;
  tutorProfileId?: string;
  busySlots?: AvailabilitySlot[];
  availability?: AvailabilitySlot[];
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
const getShiftFromStartTime = (startTime = '') => {
  const [hourText] = String(startTime).split(':');
  const hour = Number(hourText);
  if (!Number.isFinite(hour)) return '';
  if (hour < 12) return 'Sáng';
  if (hour < 18) return 'Chiều';
  return 'Tối';
};
const getEnrollmentDaysLabel = (enrollment: TutorEnrollment) =>
  (enrollment.daysOfWeek?.length ? enrollment.daysOfWeek : [enrollment.dayOfWeek])
    .filter((day): day is number => Number.isInteger(day))
    .map((day) => dayLabels[day])
    .join(' & ');
const validTutorTabs = new Set(['overview', 'schedule', 'classes', 'requests', 'history', 'profile']);
const timeSlots = Array.from({ length: 48 }, (_, index) => {
  const hour = String(Math.floor(index / 2)).padStart(2, '0');
  const minute = index % 2 === 0 ? '00' : '30';
  return { time: `${hour}:${minute}`, minutes: index * 30 };
});

const getLocalDateKey = (date: Date) => {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 10);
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

export default function TutorDashboard() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { logout: authLogout, updateUser } = useAuth();
  const urlTab = searchParams.get('tab');
  const [activeTab, setActiveTabState] = useState(urlTab && validTutorTabs.has(urlTab) ? urlTab : 'overview');
  const [profileDirty, setProfileDirty] = useState(false);
  const [pendingTab, setPendingTab] = useState<string | null>(null);
  const [profile, setProfile] = useState<TutorProfile>(emptyProfile);
  const [tutorProfileId, setTutorProfileId] = useState('');
  const [busySlots, setBusySlots] = useState<AvailabilitySlot[]>([]);
  const [savingAvailability, setSavingAvailability] = useState(false);
  const [availabilityMessage, setAvailabilityMessage] = useState('');
  const [availabilityError, setAvailabilityError] = useState('');
  const [enrollments, setEnrollments] = useState<TutorEnrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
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
  const [weekOffset, setWeekOffset] = useState(0);
  const [week, setWeek] = useState<WeekView>(() => buildWeek(0));
  const [scheduleNow] = useState(() => new Date());
  const [timeRange, setTimeRange] = useState('all');
  const [historyMonth, setHistoryMonth] = useState(getCurrentMonthKey);

  useEffect(() => {
    const nextUrlTab = searchParams.get('tab');
    setActiveTabState(nextUrlTab && validTutorTabs.has(nextUrlTab) ? nextUrlTab : 'overview');
  }, [searchParams]);

  const applyTabChange = (tab: string) => {
    setActiveTabState(tab);
    setSearchParams(tab === 'overview' ? {} : { tab }, { replace: true });
  };

  const setActiveTab = (tab: string) => {
    if (tab === activeTab) return;
    if (activeTab === 'profile' && profileDirty) {
      setPendingTab(tab);
      return;
    }
    applyTabChange(tab);
  };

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
        const response = await fetch('/api/auth/tutor/dashboard', {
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
        setTutorProfileId(data.tutorProfileId || '');
        setBusySlots(Array.isArray(data.busySlots) ? data.busySlots : []);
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
        const response = await fetch('/api/auth/tutor/dashboard', {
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

  const pendingEnrollments = enrollments.filter((item) => item.status === 'pending');
  const activeEnrollments = enrollments.filter((item) => item.status === 'active' && item.paymentStatus === 'paid');
  const approvedEnrollments = enrollments.filter((item) => item.status === 'active');
  const bookedSlots = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{ day: string; shift: string; studentName: string; subject: string; startTime: string }> = [];
    for (const item of approvedEnrollments) {
      const shift = getShiftFromStartTime(item.startTime);
      if (!shift) continue;
      const days = item.daysOfWeek?.length ? item.daysOfWeek : [item.dayOfWeek];
      for (const dayIdx of days) {
        if (!Number.isInteger(dayIdx)) continue;
        const day = dayLabels[dayIdx as number];
        const key = `${day}|${shift}`;
        if (!day || seen.has(key)) continue;
        seen.add(key);
        list.push({
          day,
          shift,
          studentName: item.studentName,
          subject: item.subject,
          startTime: item.startTime || '',
        });
      }
    }
    return list;
  }, [approvedEnrollments]);
  const uniqueStudentCount = new Set(activeEnrollments.map((item) => item.studentId)).size;
  const historyItems = useMemo<HistoryItem[]>(() => enrollments
    .flatMap((enrollment) => (enrollment.sessions || [])
      .filter((session) => session.completedAt)
      .map((session) => ({ enrollment, session })))
    .sort((a, b) => b.session.lessonDate.localeCompare(a.session.lessonDate)), [enrollments]);
  const monthHistory = historyItems.filter((item) => item.session.lessonDate.startsWith(historyMonth));
  const historyMinutes = monthHistory.reduce((total, item) => total + (item.enrollment.durationMinutes || 90), 0);
  const historyEstimate = (profile.pricePerSession > 0 || monthHistory.some((item) => item.enrollment.feePerSession))
    ? monthHistory.reduce((total, item) => total + (item.enrollment.feePerSession || profile.pricePerSession || 0), 0)
    : 0;
  const filteredRequests = pendingEnrollments.filter((item) => {
    const query = requestSearch.trim().toLocaleLowerCase('vi-VN');
    return !query || [item.studentName, item.subject, item.grade, item.className]
      .some((value) => value?.toLocaleLowerCase('vi-VN').includes(query));
  });

  const handleLogout = () => {
    authLogout();
    navigate('/login');
  };

  const handleRefresh = () => setRefreshKey((current) => current + 1);

  const handleProfileUpdated = (updated: MergedTutorProfile) => {
    setProfile((current) => ({
      ...current,
      fullName: updated.fullName,
      email: updated.loginEmail || updated.email || current.email,
      phone: updated.phone,
      avatar: updated.avatar || '',
      gender: updated.gender || '',
      birthYear: updated.birthYear ?? null,
      region: updated.region || '',
      city: updated.city || '',
      institution: updated.education || '',
      major: updated.major || '',
      title: updated.title || '',
      subjectsTaught: updated.subjectsTaught || updated.subjects || [],
      bio: updated.bio || '',
    }));
    updateUser({ name: updated.fullName, avatar: updated.avatar || '' });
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
      const response = await fetch(`/api/auth/tutor/students/${enrollment.studentId}/enrollments/${enrollment._id}/materials`, {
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
      const response = await fetch(`/api/auth/students/${enrollment.studentId}/enrollments/${enrollment._id}/materials/${material._id}`, {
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
      const response = await fetch(`/api/auth/tutor/students/${enrollment.studentId}/enrollments/${enrollment._id}`, {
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
      if (status === 'active') {
        const shift = getShiftFromStartTime(enrollment.startTime);
        if (shift) {
          const days = enrollment.daysOfWeek?.length ? enrollment.daysOfWeek : [enrollment.dayOfWeek];
          const bookedKeys = new Set(
            days.filter((dayIdx): dayIdx is number => Number.isInteger(dayIdx)).map((dayIdx) => `${dayLabels[dayIdx]}|${shift}`),
          );
          if (bookedKeys.size > 0) {
            setBusySlots((current) => current.filter((slot) => !bookedKeys.has(`${slot.day}|${slot.shift}`)));
          }
        }
      }
      setRequestMessage(status === 'active'
        ? `Đã nhận học viên ${enrollment.studentName}. Lịch dạy đã được cập nhật thành "Có lịch".`
        : `Đã từ chối yêu cầu của ${enrollment.studentName}.`);
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'Không thể kết nối đến máy chủ');
    } finally {
      setProcessingId('');
    }
  };

  const handleSaveAvailability = async () => {
    if (!tutorProfileId) {
      setAvailabilityError('Không tìm thấy mã hồ sơ gia sư để lưu lịch.');
      return;
    }
    setSavingAvailability(true);
    setAvailabilityMessage('');
    setAvailabilityError('');
    try {
      const updated = await updateAvailability(tutorProfileId, { busySlots });
      setBusySlots(Array.isArray(updated.busySlots) ? updated.busySlots : busySlots);
      setAvailabilityMessage('Đã lưu lịch thành công. Các ô bỏ trống sẽ là lịch rảnh cho học viên đăng ký.');
    } catch (error) {
      setAvailabilityError(error instanceof Error ? error.message : 'Không thể lưu lịch.');
    } finally {
      setSavingAvailability(false);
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
        `/api/auth/tutor/students/${reportEnrollment.studentId}/enrollments/${reportEnrollment._id}/sessions/${reportDate}/complete`,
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

  const openLessonReport = (enrollment: TutorEnrollment) => {
    const date = sessionDates[enrollment._id] ?? latestSessionDates[enrollment._id] ?? '';
    if (!date) return;
    setReportEnrollment(enrollment);
    setReportDate(date);
    setReportRating(5);
    setReportFeedback('');
    setReportError('');
  };

  const renderEnrollmentCard = (enrollment: TutorEnrollment, isRequest = false) => {
    const sessionDate = sessionDates[enrollment._id] ?? latestSessionDates[enrollment._id] ?? '';
    const completedSession = enrollment.sessions?.find((session) => session.lessonDate === sessionDate && session.completedAt);
    const completedSessionCount = enrollment.sessions?.filter((session) => session.completedAt).length || 0;
    return (
      <article className="tutor-enrollment-card" key={enrollment._id}>
        <div className="tutor-enrollment-heading">
          <div className="tutor-student-avatar"><Users size={19}/></div>
          <div className="tutor-enrollment-student">
            <strong>{enrollment.studentName}</strong>
            <span>{enrollment.grade || enrollment.className || 'Khối lớp chưa cập nhật'}</span>
          </div>
          <span className={`tutor-status-badge ${isRequest ? 'pending' : 'active'}`}>{isRequest ? 'Chờ duyệt' : 'Đang dạy'}</span>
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
        {!isRequest && enrollment.totalSessions ? (
          <p className="tutor-enrollment-period">Buổi đã hoàn thành: {completedSessionCount}/{enrollment.totalSessions}</p>
        ) : null}
        {isRequest ? (
          <div className="tutor-request-actions">
            <button type="button" className="tutor-accept-button" disabled={processingId === enrollment._id} onClick={() => handleEnrollmentDecision(enrollment, 'active')}>
              <Check size={16}/> Nhận học viên
            </button>
            <button type="button" className="tutor-reject-button" disabled={processingId === enrollment._id} onClick={() => handleEnrollmentDecision(enrollment, 'rejected')}>
              <X size={16}/> Từ chối
            </button>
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
        {!isRequest && enrollment.paymentStatus === 'paid' && enrollment.paymentRecipient === 'center' && (
          <p className="tutor-enrollment-period">
            {enrollment.tutorPayout
              ? `Trung tâm đã ghi nhận trả lương ${formatCurrency(enrollment.tutorPayout.amount)} · ${new Date(enrollment.tutorPayout.paidAt).toLocaleDateString('vi-VN')}`
              : 'Trung tâm chưa ghi nhận trả lương cho lớp này.'}
          </p>
        )}
        {!isRequest && enrollment.paymentStatus === 'paid' && (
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
  const nextScheduledEnrollment = activeEnrollments
    .map((enrollment) => ({ enrollment, dateKey: getNextScheduledDate(enrollment, scheduleNow) }))
    .filter((item) => item.dateKey)
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey)
      || (a.enrollment.startTime || '').localeCompare(b.enrollment.startTime || ''))[0];

  const navigation = [
    { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
    { id: 'schedule', label: 'Lịch dạy', icon: CalendarDays },
    { id: 'classes', label: 'Quản lý lớp', icon: BookOpen },
    { id: 'requests', label: 'Yêu cầu học', icon: Target, badge: pendingEnrollments.length },
    { id: 'history', label: 'Lịch sử dạy', icon: History },
    { id: 'profile', label: 'Hồ sơ', icon: Users },
  ];

  return (
    <div className="student-dashboard tutor-dashboard">
      <AppSidebar
        items={navigation}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onLogoClick={() => setActiveTab('overview')}
        onLogout={handleLogout}
        navAriaLabel="Điều hướng chính"
      />

      <div className="tutor-workspace">
        <header className="tutor-topbar">
          <div className="tutor-topbar-brand">
            <div className="tutor-brand-icon"><GraduationCap size={19}/></div>
            <div><strong>TutorCenter</strong><span>Không gian gia sư</span></div>
          </div>
          <div className="tutor-topbar-user">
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
                  <span><i className="tutor-dot blue"/> <strong>{activeEnrollments.length}</strong> lớp đã nhận</span>
                  <button type="button" onClick={handleRefresh}><RefreshCw size={13}/> Làm mới danh sách</button>
                </div>
                {requestMessage && <p className="tutor-feedback tutor-feedback-success" role="status">{requestMessage}</p>}
                {requestError && <p className="tutor-feedback tutor-feedback-error" role="alert">{requestError}</p>}
                {pendingEnrollments.length === 0
                  ? <div className="tutor-open-empty"><span><Target size={22}/></span><strong>Chưa có yêu cầu học mới</strong><p>Khi học viên đăng ký lớp với bạn, yêu cầu sẽ xuất hiện tại đây.</p></div>
                  : <div className="tutor-request-list">{pendingEnrollments.slice(0, 3).map((item) => renderEnrollmentCard(item, true))}</div>}
              </section>

              <section className="tutor-overview-stats">
                <article><span className="tutor-stat-icon"><BookOpen size={18}/></span><div><strong>{activeEnrollments.length}</strong><span>Lớp đang dạy</span></div></article>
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
                  ? <div className="tutor-open-empty"><span><CalendarDays size={22}/></span><strong>Chưa có buổi dạy nào</strong><p>Lịch sẽ được cập nhật khi bạn nhận lớp.</p></div>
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
                          <article
                            className="tutor-calendar-event"
                            key={`${enrollment._id}-${week.days[dayIndex].key}`}
                            style={{ gridColumn: dayIndex + 2, gridRow: `${slotIndex + 2} / span ${durationRows}` }}
                          >
                            <strong>{enrollment.startTime} · {enrollment.subject}</strong>
                            <span>{enrollment.studentName}</span>
                            <small>{enrollment.className} · {enrollment.durationMinutes || 90} phút</small>
                            {enrollment.meetingLink
                              ? <a className="tutor-calendar-room-link" href={enrollment.meetingLink} target="_blank" rel="noreferrer">Mở phòng học ↗</a>
                              : <small className="tutor-calendar-room-missing">Chưa có link phòng học</small>}
                          </article>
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
                    <span className="tutor-section-kicker">QUẢN LÝ LỊCH TUẦN</span>
                    <h2>Lịch dạy &amp; lịch rảnh trong tuần</h2>
                    <p>Bấm để đánh dấu các buổi đã có lịch. Những ô bỏ trống (—) sẽ là lịch rảnh để học viên đăng ký; khi duyệt học viên, ca học tự động đổi thành &quot;Có lịch&quot;.</p>
                  </div>
                  <div className="tutor-availability-legend">
                    <span className="legend-booked">Có lịch</span>
                    <span className="legend-empty">— Trống (Rảnh)</span>
                  </div>
                </header>
                <AvailabilityGrid
                  className="tutor-availability-theme-blue"
                  busySlots={busySlots}
                  bookedSlots={bookedSlots}
                  onChange={(next) => {
                    setBusySlots(next);
                    setAvailabilityMessage('');
                    setAvailabilityError('');
                  }}
                />
                {availabilityError && <p className="tutor-feedback tutor-feedback-error" role="alert">{availabilityError}</p>}
                {availabilityMessage && <p className="tutor-feedback tutor-feedback-success" role="status">{availabilityMessage}</p>}
                <div className="tutor-availability-actions">
                  <button
                    type="button"
                    className="tutor-save-profile"
                    disabled={savingAvailability}
                    onClick={handleSaveAvailability}
                  >
                    {savingAvailability ? 'Đang lưu...' : 'Lưu lịch'}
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
                <header className="tutor-section-heading"><div><span className="tutor-section-kicker">ĐANG HOẠT ĐỘNG</span><h2>{activeEnrollments.length} lớp đã nhận</h2></div><button type="button" className="tutor-refresh-button" onClick={handleRefresh}><RefreshCw size={15}/> Làm mới</button></header>
                {activeEnrollments.length === 0
                  ? <div className="tutor-open-empty"><span><BookOpen size={22}/></span><strong>Bạn chưa nhận lớp nào</strong><p>Các lớp đã được xác nhận sẽ xuất hiện tại đây.</p></div>
                  : <div className="tutor-request-list">{activeEnrollments.map((item) => renderEnrollmentCard(item))}</div>}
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
                <span>{monthHistory.length} buổi trong lịch sử</span>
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

          {!loading && !loadError && activeTab === 'profile' && (
            <TutorProfileTab
              onProfileUpdated={handleProfileUpdated}
              onDirtyChange={setProfileDirty}
            />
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
                applyTabChange(target);
              }}
            />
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
