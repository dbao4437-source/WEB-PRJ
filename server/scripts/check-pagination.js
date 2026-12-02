import assert from 'node:assert/strict'

const apiBaseUrl = process.env.TUTORCENTER_API_URL || 'http://localhost:5000/api'
const limit = 9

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
  const thirdPage = await getTutorPage(3)

  assert.equal(firstPage.total, secondPage.total, 'total giữa trang 1 và trang 2 không khớp.')
  assert.equal(firstPage.total, thirdPage.total, 'total giữa trang 1 và trang 3 không khớp.')
  assert.equal(firstPage.total, 24, `Cần 24 gia sư sau seed, hiện API báo ${firstPage.total}.`)
  assert.equal(firstPage.totalPages, 3, '24 gia sư với limit 9 phải có 3 trang.')
  assert.equal(secondPage.totalPages, firstPage.totalPages, 'totalPages giữa trang 1 và trang 2 không khớp.')
  assert.equal(thirdPage.totalPages, firstPage.totalPages, 'totalPages giữa trang 1 và trang 3 không khớp.')
  assert.equal(firstPage.data.length, 9, 'Trang 1 cần có 9 gia sư.')
  assert.equal(secondPage.data.length, 9, 'Trang 2 cần có 9 gia sư.')
  assert.equal(thirdPage.data.length, 6, 'Trang 3 cần có 6 gia sư.')

  const seenIds = new Set()
  for (const [pageNumber, pageData] of [
    [1, firstPage.data],
    [2, secondPage.data],
    [3, thirdPage.data],
  ]) {
    for (const tutor of pageData) {
      const id = String(tutor.id || tutor._id)
      assert.ok(!seenIds.has(id), `Phát hiện ID trùng ở trang ${pageNumber}: ${id}.`)
      seenIds.add(id)
    }
  }

  console.log('Phân trang đạt: page 1 = 9, page 2 = 9, page 3 = 6, total = 24, totalPages = 3, không trùng ID.')
}

checkPagination().catch(error => {
  console.error('Kiểm tra phân trang thất bại:', error.message)
  process.exitCode = 1
})
