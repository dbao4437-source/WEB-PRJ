import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext.jsx'
import { getTutor, updateAvailability } from '../api/tutorApi.js'
import AvailabilityGrid from '../components/AvailabilityGrid.jsx'
export default function TutorSchedule(){
 const {user}=useAuth(),[busySlots,setBusySlots]=useState([]),[bookedSlots,setBookedSlots]=useState([]),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[message,setMessage]=useState('')
 useEffect(()=>{let alive=true;getTutor(user.tutorId).then(t=>{if(alive){setBusySlots(t.busySlots||[]);setBookedSlots(t.bookedSlots||[])}}).catch(e=>{if(alive)setMessage(e.message)}).finally(()=>{if(alive)setLoading(false)});return()=>{alive=false}},[user.tutorId])
 async function save(){setSaving(true);setMessage('');try{const updated=await updateAvailability(user.tutorId,{busySlots});setBusySlots(updated.busySlots||busySlots);setBookedSlots(updated.bookedSlots||bookedSlots);setMessage('Đã lưu lịch thành công.')}catch(e){setMessage(e.message||'Không lưu được lịch.')}finally{setSaving(false)}}
 return <><div className="student-banner"><span className="banner-tag">Khu vực gia sư</span><h1>Lịch dạy của tôi</h1><p>Đánh dấu các buổi bạn đã có lịch. Những ô bỏ trống sẽ là lịch rảnh hiển thị để học viên đăng ký.</p></div><section className="admin-panel"><h2>Lịch dạy trong tuần</h2>{loading?<p>Đang tải lịch…</p>:<AvailabilityGrid busySlots={busySlots} bookedSlots={bookedSlots} onChange={setBusySlots} />}{message&&<p className="role-message" role="status">{message}</p>}<button className="btn-primary-custom role-save" onClick={save} disabled={loading||saving}>{saving?'Đang lưu…':'Lưu lịch'}</button></section></>
}
