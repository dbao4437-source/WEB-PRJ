export type Slot = {
  dayOfWeek: number;
  timeSlot: string;
  isBooked: boolean;
};

export type AvailabilitySlot = {
  day: string;
  shift: string;
};

export type BookedSlot = {
  day: string;
  shift: string;
  studentName?: string;
  subject?: string;
  startTime?: string;
};

export type TutorReview = {
  studentName: string;
  rating: number;
  comment: string;
  date?: string;
};

export type TutorStats = {
  studentsCount: number;
  lessonsCount: number;
  responseTime: string;
};

export type Tutor = {
  id: string;
  _id: string;
  userId?: string;
  name: string;
  fullName: string;
  email?: string;
  loginEmail?: string;
  avatar?: string;
  bio?: string;
  title?: string;
  rating: number;
  experienceYears: number;
  fee: number;
  hourlyRate: number;
  pricePerSession?: number;
  sessionsPerCourse?: number;
  pricePer25Min?: number;
  subjects: string[];
  subjectsTaught: string[];
  levels: string[];
  gradeLevels: string[];
  areas: string[];
  location?: string;
  mode: string;
  teachingFormat: string;
  teachingModes: ('online' | 'offline')[];
  education?: string;
  major?: string;
  certificates?: string[];
  availability: AvailabilitySlot[];
  busySlots?: AvailabilitySlot[];
  bookedSlots?: BookedSlot[];
  weeklyAvailability: Slot[];
  teachingStyle?: string;
  achievements?: string[];
  stats?: TutorStats;
  reviews?: TutorReview[];
  phone?: string;
  contactEmail?: string;
};

export type TutorFilters = {
  q: string;
  subject: string;
  level: string;
  area: string;
  mode: string;
  day: string;
  shift: string;
};

export type TutorPageResult = {
  data: Tutor[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};
