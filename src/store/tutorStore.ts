import { create } from 'zustand';
import { getTutors } from '../api/tutorApi.js';
import type { Tutor, TutorFilters, TutorPageResult } from '../types';

export const INITIAL_TUTOR_FILTERS: TutorFilters = {
  q: '',
  subject: '',
  level: '',
  area: '',
  mode: '',
  day: '',
  shift: '',
};

type TutorStoreState = {
  filters: TutorFilters;
  sort: string;
  tutors: Tutor[];
  loading: boolean;
  error: string;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  setPage: (page: number) => void;
  setTutorPageInfo: (info: { page: number; limit: number; total: number; totalPages: number }) => void;
  setFilter: (key: keyof TutorFilters, value: string) => void;
  setFilters: (next: Partial<TutorFilters>, nextPage?: number) => void;
  setSort: (sort: string, nextPage?: number) => void;
  resetFilters: () => void;
  setError: (error: string) => void;
  loadTutors: () => Promise<void>;
};

export const useTutorStore = create<TutorStoreState>((set, get) => ({
  filters: INITIAL_TUTOR_FILTERS,
  sort: 'default',
  tutors: [],
  loading: false,
  error: '',
  page: 1,
  limit: 9,
  total: 0,
  totalPages: 0,
  setPage: (page) => set({ page: Math.max(1, page) }),
  setTutorPageInfo: (info) => set({
    page: info.page,
    limit: info.limit,
    total: info.total,
    totalPages: info.totalPages,
  }),
  setFilter: (key, value) => set((state) => ({
    filters: { ...state.filters, [key]: value },
    page: 1,
  })),
  setFilters: (next, nextPage = 1) => set((state) => ({
    filters: { ...state.filters, ...next },
    page: Math.max(1, nextPage),
  })),
  setSort: (sort, nextPage = 1) => set({ sort: sort || 'default', page: Math.max(1, nextPage) }),
  resetFilters: () => set({ filters: INITIAL_TUTOR_FILTERS, sort: 'default', page: 1 }),
  setError: (error) => set({ error }),
  loadTutors: async () => {
    set({ loading: true, error: '' });
    try {
      const { filters, sort, page, limit } = get();
      const result = (await getTutors({ ...filters, sort, page, limit })) as TutorPageResult;
      set({
        tutors: result.data || [],
        total: result.total || 0,
        page: result.page || page,
        limit: result.limit || limit,
        totalPages: result.totalPages || 0,
        loading: false,
      });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Không tải được danh sách gia sư.',
        loading: false,
      });
    }
  },
}));
