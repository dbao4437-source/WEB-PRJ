import assert from 'node:assert/strict'

const apiBaseUrl = process.env.TUTORCENTER_API_URL || 'http://localhost:5000/api'
const limit = 10

async function getTutorPage(page) {
  const response = await fetch(`${apiBaseUrl}/tutors?page=${page}&limit=${limit}`)
  const payload = await response.json().catch(() => null)

  assert.equal(
    response.status,
    200,
    `GET /api/tutors?page=${page}&limit=${limit} trả HTTP ${response.status}.`,
  )
  assert.ok(Array.isArray(payload?.data), `Trang ${page} không có mảng data.`)
  assert.equal(payload.page, page, `Server trả sai page cho trang ${page}.`)
  assert.equal(payload.limit, limit, 'Server trả sai limit.')

  return payload
}

async function checkPagination() {
  const firstPage = await getTutorPage(1)
  const secondPage = await getTutorPage(2)

  assert.equal(firstPage.total, secondPage.total, 'total giữa hai trang không khớp.')
  assert.equal(firstPage.total, 20, `Cần 20 gia sư sau seed, hiện API báo ${firstPage.total}.`)
  assert.equal(firstPage.totalPages, 2, '20 gia sư với limit 10 phải có hai trang.')
  assert.equal(secondPage.totalPages, firstPage.totalPages, 'totalPages giữa hai trang không khớp.')
  assert.equal(firstPage.data.length, 10, 'Trang 1 cần có 10 gia sư.')
  assert.equal(secondPage.data.length, 10, 'Trang 2 cần có 10 gia sư.')

  const firstPageIds = new Set(firstPage.data.map(tutor => tutor.id || tutor._id))
  const secondPageIds = secondPage.data.map(tutor => tutor.id || tutor._id)
  const duplicateIds = secondPageIds.filter(id => firstPageIds.has(id))
  assert.equal(duplicateIds.length, 0, `Hai trang có ID trùng: ${duplicateIds.join(', ')}.`)

  console.log('Phân trang đạt: page 1 = 10, page 2 = 10, total = 20, không trùng ID.')
}

checkPagination().catch(error => {
  console.error('Kiểm tra phân trang thất bại:', error.message)
  process.exitCode = 1
})
