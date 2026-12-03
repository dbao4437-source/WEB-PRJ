import { useEffect, useMemo, useRef, useState } from 'react'
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react'
import { AREA_OPTIONS, LEVEL_OPTIONS, SUBJECT_OPTIONS } from '../../constants/options.js'
import TutorCard from '../components/TutorCard.jsx'
import TutorSearchAutocomplete from '../components/TutorSearchAutocomplete.jsx'
import { getTutors } from '../api/tutorApi.js'
import { useTutorStore } from '../store/tutorStore'
import './TutorList.css'

const blank = { q: '', subject: '', level: '', area: '', mode: '', day: '', shift: '' }
const days = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ Nhật']
const sortOptions = [
  { value: 'default', label: 'Mặc định' },
  { value: 'fee-asc', label: 'Học phí: Thấp đến cao' },
  { value: 'fee-desc', label: 'Học phí: Cao đến thấp' },
  { value: 'rating-desc', label: 'Đánh giá: Cao nhất' },
  { value: 'rating-asc', label: 'Đánh giá: Thấp nhất' },
  { value: 'experience-desc', label: 'Kinh nghiệm: Nhiều nhất' },
]

function FilterField({ label, children }) {
  return (
    <label className="tutor-filter-field">
      <span>{label}</span>
      {children}
    </label>
  )
}

function TutorSkeletonGrid() {
  return (
    <div className="tc-tutor-grid" aria-label="Đang tải danh sách gia sư">
      {Array.from({ length: 6 }).map((_, index) => (
        <div className="tc-tutor-card tc-skeleton-card" key={index} aria-hidden="true">
          <div className="tc-card-head">
            <div className="tc-skeleton-box tc-skeleton-avatar" />
            <div className="tc-card-identity">
              <div className="tc-skeleton-box tc-skeleton-line medium" />
              <div className="tc-skeleton-box tc-skeleton-line short" />
            </div>
          </div>
          <div className="tc-skeleton-box tc-skeleton-line medium" />
          <div className="tc-skeleton-box tc-skeleton-line" />
          <div className="tc-skeleton-box tc-skeleton-line short" />
          <div className="tc-card-footer">
            <div className="tc-skeleton-box tc-skeleton-line short" />
            <div className="tc-skeleton-box tc-skeleton-btn" />
          </div>
        </div>
      ))}
    </div>
  )
}

export default function TutorList() {
  const [form, setForm] = useState(blank)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('default')
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [tutors, setTutors] = useState([])
  const [suggestionTutors, setSuggestionTutors] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  const page = useTutorStore(state => state.page)
  const limit = useTutorStore(state => state.limit)
  const total = useTutorStore(state => state.total)
  const totalPages = useTutorStore(state => state.totalPages)
  const setPage = useTutorStore(state => state.setPage)
  const setTutorPageInfo = useTutorStore(state => state.setTutorPageInfo)

  const suggestionDataLoaded = useRef(false)

  useEffect(() => {
    const id = setTimeout(() => {
      setForm(value => {
        if (value.q === search) return value
        setPage(1)
        return { ...value, q: search }
      })
    }, 400)
    return () => clearTimeout(id)
  }, [search, setPage])

  const query = useMemo(() => form, [form])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    getTutors({ ...query, sort, page, limit })
      .then(result => {
        if (!active) return
        const data = result.data || []
        setTutors(data)
        setTutorPageInfo({
          page: result.page,
          limit: result.limit,
          total: result.total,
          totalPages: result.totalPages,
        })
        if (!suggestionDataLoaded.current) {
          suggestionDataLoaded.current = true
          setSuggestionTutors(data)
        }
      })
      .catch(err => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [query, sort, page, limit, retry, setTutorPageInfo])

  const visibleTutors = useMemo(() => {
    const result = [...tutors]
    switch (sort) {
      case 'fee-asc':
        return result.sort((a, b) => Number(a.fee) - Number(b.fee))
      case 'fee-desc':
        return result.sort((a, b) => Number(b.fee) - Number(a.fee))
      case 'rating-desc':
        return result.sort((a, b) => Number(b.rating) - Number(a.rating))
      case 'rating-asc':
        return result.sort((a, b) => Number(a.rating) - Number(b.rating))
      case 'experience-desc':
        return result.sort((a, b) => Number(b.experienceYears) - Number(a.experienceYears))
      default:
        return result
    }
  }, [tutors, sort])

  const change = (key, value) => {
    setPage(1)
    setForm(old => ({ ...old, [key]: value }))
  }

  const searchNow = () => {
    setPage(1)
    setForm(old => (old.q === search ? old : { ...old, q: search }))
    setRetry(value => value + 1)
  }

  const reset = () => {
    setPage(1)
    setForm(blank)
    setSearch('')
    setSort('default')
  }

  const advancedFilterCount = [
    Boolean(form.mode),
    Boolean(form.day),
    Boolean(form.shift),
    sort !== 'default',
  ].filter(Boolean).length

  useEffect(() => {
    if (advancedFilterCount > 0) {
      setAdvancedOpen(true)
    }
  }, [advancedFilterCount])

  const showAdvanced = advancedOpen || advancedFilterCount > 0
  const hasActiveFilters = Boolean(
    search.trim() ||
      form.subject ||
      form.level ||
      form.area ||
      form.mode ||
      form.day ||
      form.shift ||
      sort !== 'default',
  )

  return (
    <div className="tutor-list-page">
      <section className="tutor-header-shell">
        <div className="student-banner tutor-compact-banner">
          <span className="banner-tag">Đội ngũ gia sư chất lượng</span>
          <h1>Tìm gia sư phù hợp với bạn</h1>
          <p>Lọc theo môn học, cấp lớp, khu vực và thời gian rảnh.</p>
        </div>

        <div className="tutor-filter-panel" aria-label="Bộ lọc gia sư">
          <div className="tutor-filter-main">
            <div className="tutor-keyword-group">
              <FilterField label="Từ khóa">
                <TutorSearchAutocomplete value={search} onChange={setSearch} tutors={suggestionTutors} />
              </FilterField>
              <button
                className="tutor-search-button"
                type="button"
                aria-label="Tìm gia sư"
                onClick={searchNow}
              >
                <Search size={18} aria-hidden="true" />
              </button>
            </div>

            <FilterField label="Môn học">
              <select
                className="filter-select"
                value={form.subject}
                onChange={event => change('subject', event.target.value)}
              >
                <option value="">Tất cả môn</option>
                {SUBJECT_OPTIONS.map(item => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </FilterField>

            <FilterField label="Cấp lớp">
              <select
                className="filter-select"
                value={form.level}
                onChange={event => change('level', event.target.value)}
              >
                <option value="">Tất cả cấp lớp</option>
                {LEVEL_OPTIONS.map(item => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </FilterField>

            <FilterField label="Khu vực">
              <select
                className="filter-select"
                value={form.area}
                onChange={event => change('area', event.target.value)}
              >
                <option value="">Tất cả khu vực</option>
                {AREA_OPTIONS.map(item => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </FilterField>
          </div>

          <div className="tutor-filter-controls">
            <button
              type="button"
              className="tutor-advanced-toggle"
              aria-expanded={showAdvanced}
              onClick={() => setAdvancedOpen(open => !open)}
            >
              <SlidersHorizontal size={15} aria-hidden="true" />
              Bộ lọc nâng cao{advancedFilterCount > 0 ? ` (${advancedFilterCount})` : ''}
            </button>
          </div>

          {showAdvanced && (
            <div className="tutor-filter-advanced">
              <FilterField label="Hình thức">
                <select
                  className="filter-select"
                  value={form.mode}
                  onChange={event => change('mode', event.target.value)}
                >
                  <option value="">Online &amp; Offline</option>
                  <option>Online</option>
                  <option>Offline</option>
                </select>
              </FilterField>

              <FilterField label="Ngày dạy">
                <select
                  className="filter-select"
                  value={form.day}
                  onChange={event => change('day', event.target.value)}
                >
                  <option value="">Mọi ngày</option>
                  {days.map(item => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </FilterField>

              <FilterField label="Ca dạy">
                <select
                  className="filter-select"
                  value={form.shift}
                  onChange={event => change('shift', event.target.value)}
                >
                  <option value="">Mọi ca</option>
                  {['Sáng', 'Chiều', 'Tối'].map(item => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </FilterField>

              <FilterField label="Sắp xếp">
                <select
                  className="filter-select"
                  value={sort}
                  onChange={event => {
                    setPage(1)
                    setSort(event.target.value)
                  }}
                >
                  {sortOptions.map(item => (
                    <option value={item.value} key={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </FilterField>
            </div>
          )}

          <div className="tutor-filter-reset-row">
            <button
              type="button"
              className={`tutor-reset-link${hasActiveFilters ? ' is-active' : ''}`}
              disabled={!hasActiveFilters}
              onClick={reset}
            >
              <RotateCcw size={13} aria-hidden="true" />
              Đặt lại bộ lọc
            </button>
          </div>
        </div>
      </section>

      <div className="tc-results-head">
        <h2>
          Danh sách gia sư <span className="tutor-count-badge">{loading ? '…' : total}</span>
        </h2>
        <span>{loading ? 'Đang tải danh sách…' : 'Chọn một hồ sơ để xem thông tin chi tiết'}</span>
      </div>

      {error && (
        <div className="tc-notice error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn-outline-custom" onClick={() => setRetry(value => value + 1)}>
            Thử lại
          </button>
        </div>
      )}

      {loading ? (
        <TutorSkeletonGrid />
      ) : error ? null : visibleTutors.length ? (
        <div className="tc-tutor-grid">
          {visibleTutors.map(tutor => (
            <TutorCard key={tutor.id} tutor={tutor} />
          ))}
        </div>
      ) : (
        <div className="tc-empty-state">
          <h3>Không tìm thấy gia sư phù hợp</h3>
          <p>Hãy thử đổi từ khóa hoặc xóa bớt bộ lọc để xem nhiều gia sư hơn.</p>
          <button type="button" className="tutor-reset-button" onClick={reset}>
            <RotateCcw size={14} aria-hidden="true" />
            Đặt lại bộ lọc
          </button>
        </div>
      )}

      {!loading && !error && totalPages > 1 && (
        <nav className="tutor-pagination" aria-label="Phân trang danh sách gia sư">
          <button type="button" onClick={() => setPage(page - 1)} disabled={page <= 1}>
            Trước
          </button>
          <span>
            Trang {page} / {totalPages}
          </span>
          <button type="button" onClick={() => setPage(page + 1)} disabled={page >= totalPages}>
            Sau
          </button>
        </nav>
      )}
    </div>
  )
}
