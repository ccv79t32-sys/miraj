import React, { useEffect, useState } from 'react'
import { Plus, Trash2, Share2, Bell, CalendarPlus, ArrowRight, HeartHandshake } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { n, Modal, shareCard, downloadICS } from '../lib/utils'

const VERSES = [
  'وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ',
  'فَاصْبِرْ إِنَّ وَعْدَ اللَّهِ حَقٌّ',
  'إِنَّ مَعَ الْعُسْرِ يُسْرًا',
  'وَاسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ',
  'إِنَّ اللَّهَ مَعَ الصَّابِرِينَ'
]
const DAY = 86400000
const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d }
const daysBetween = (a, b) => Math.floor((b - a) / DAY)

function stats(ch) {
  const start = new Date(ch.start_date + 'T00:00:00')
  const total = Math.max(0, daysBetween(start, today0()) + 1)
  const relapses = (ch.relapses || []).map((r) => new Date(r + 'T00:00:00')).sort((a, b) => a - b)
  const points = [start, ...relapses, new Date(today0().getTime() + DAY)]
  let longest = 0
  for (let i = 1; i < points.length; i++) longest = Math.max(longest, daysBetween(points[i - 1], points[i]))
  const last = relapses.length ? relapses[relapses.length - 1] : start
  const current = Math.max(0, daysBetween(last, new Date(today0().getTime() + DAY)))
  return { total: Math.min(total, ch.duration), current, longest, relapseSet: new Set(ch.relapses || []) }
}

export default function Thabat({ profile, code }) {
  const [list, setList] = useState([])
  const [creating, setCreating] = useState(false)
  const [openId, setOpenId] = useState(null)

  const load = async () => {
    const cached = localStorage.getItem('miraj_thabat')
    if (cached) setList(JSON.parse(cached))
    const { data } = await supabase.from('thabat_challenges').select('*').eq('recovery_code', code).order('created_at', { ascending: false })
    if (data) { setList(data); localStorage.setItem('miraj_thabat', JSON.stringify(data)) }
  }
  useEffect(() => { if (code) load() }, [code])

  // تذكير يومي أثناء فتح التطبيق
  useEffect(() => {
    const t = setInterval(() => {
      const hm = new Date().toTimeString().slice(0, 5)
      list.forEach((c) => {
        if (c.reminder_time === hm && Notification.permission === 'granted' && localStorage.getItem('miraj_notified_' + c.id) !== new Date().toDateString()) {
          new Notification('مِعراج', { body: `تذكير: ${c.title}` })
          localStorage.setItem('miraj_notified_' + c.id, new Date().toDateString())
        }
      })
    }, 30000)
    return () => clearInterval(t)
  }, [list])

  const active = list.length
  const doneDays = list.reduce((s, c) => s + stats(c).current, 0)
  const open = list.find((c) => c.id === openId)

  if (open) return <Details ch={open} nick={profile.nickname} onBack={() => setOpenId(null)} reload={load} />

  return (
    <div className="space-y-4">
      <div className="card text-center">
        <p className="font-bold text-gold">أحب الأعمال إلى الله أدومها وإن قلّ</p>
        <p className="quran text-lg mt-2">«وَالَّذِينَ جَاهَدُوا فِينَا لَنَهْدِيَنَّهُمْ سُبُلَنَا»</p>
        <div className="grid grid-cols-2 gap-3 mt-3">
          <div><p className="text-2xl font-cairo font-extrabold text-teal dark:text-emerald">{n(active)}</p><p className="text-xs">تحديات نشطة</p></div>
          <div><p className="text-2xl font-cairo font-extrabold text-teal dark:text-emerald">{n(doneDays)}</p><p className="text-xs">أيام منجزة</p></div>
        </div>
      </div>
      <button className="btn w-full flex items-center justify-center gap-2" onClick={() => setCreating(true)}><Plus size={18} />تحدٍ جديد</button>
      {list.map((c) => {
        const s = stats(c)
        return (
          <button key={c.id} onClick={() => setOpenId(c.id)} className="card w-full text-right">
            <p className="font-bold">{c.type === 'quit' ? '🛡' : '🌱'} {c.title}</p>
            <p className="text-xs text-slate-500 mt-1">سلسلة حالية: {n(s.current)} من {n(c.duration)} يوماً</p>
            <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded mt-2"><div className="h-2 bg-emerald rounded" style={{ width: `${Math.min(100, (s.current / c.duration) * 100)}%` }} /></div>
          </button>
        )
      })}
      {creating && <CreateModal code={code} onClose={() => setCreating(false)} onDone={() => { setCreating(false); load() }} />}
    </div>
  )
}

function CreateModal({ code, onClose, onDone }) {
  const [title, setTitle] = useState('')
  const [type, setType] = useState('build')
  const [duration, setDuration] = useState(30)
  const [custom, setCustom] = useState('')
  const [time, setTime] = useState('')

  const submit = async () => {
    if (!title.trim()) return
    const d = custom ? parseInt(custom) : duration
    const start = new Date(); const sd = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`
    await supabase.from('thabat_challenges').insert({
      recovery_code: code, title: title.trim(), type, duration: d, start_date: sd,
      reminder_time: time || null, relapses: [], day_notes: {}
    })
    if (time) {
      if ('Notification' in window && Notification.permission === 'default') await Notification.requestPermission()
      downloadICS(title, time)
    }
    onDone()
  }

  return (
    <Modal onClose={onClose}>
      <h3 className="font-cairo font-bold text-lg mb-3">تحدٍ جديد</h3>
      <input className="input mb-3" placeholder="عنوان العادة" value={title} onChange={(e) => setTitle(e.target.value)} />
      <div className="grid grid-cols-2 gap-2 mb-3">
        {[['build', '🌱 بناء عادة إيجابية'], ['quit', '🛡 ترك عادة سلبية']].map(([k, l]) => (
          <button key={k} onClick={() => setType(k)} className={`p-2 rounded-xl border text-sm ${type === k ? 'bg-teal text-white border-teal' : 'border-slate-300 dark:border-slate-600'}`}>{l}</button>
        ))}
      </div>
      <div className="flex gap-2 flex-wrap mb-3">
        {[21, 30, 60, 90].map((d) => (
          <button key={d} onClick={() => { setDuration(d); setCustom('') }} className={`px-3 py-1 rounded-full border ${!custom && duration === d ? 'bg-gold text-white border-gold' : 'border-slate-300 dark:border-slate-600'}`}>{n(d)}</button>
        ))}
        <input className="input w-24" type="number" placeholder="مخصص" value={custom} onChange={(e) => setCustom(e.target.value)} />
      </div>
      <label className="text-sm flex items-center gap-1 mb-1"><Bell size={14} />وقت التذكير اليومي (اختياري)</label>
      <input type="time" className="input mb-4" value={time} onChange={(e) => setTime(e.target.value)} />
      <button className="btn w-full" onClick={submit}>ابدأ التحدي</button>
    </Modal>
  )
}

function Details({ ch, nick, onBack, reload }) {
  const s = stats(ch)
  const [relapse, setRelapse] = useState(false)
  const [del, setDel] = useState(false)
  const [noteDay, setNoteDay] = useState(null)
  const [note, setNote] = useState('')
  const verse = VERSES[s.current % VERSES.length]
  const notes = ch.day_notes || {}

  const doRelapse = async () => {
    const d = today0(); const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    await supabase.from('thabat_challenges').update({ relapses: [...(ch.relapses || []), key] }).eq('id', ch.id)
    setRelapse(false); reload()
  }
  const saveNote = async () => {
    await supabase.from('thabat_challenges').update({ day_notes: { ...notes, [noteDay]: note } }).eq('id', ch.id)
    setNoteDay(null); reload()
  }
  const remove = async () => { await supabase.from('thabat_challenges').delete().eq('id', ch.id); onBack(); reload() }

  return (
    <div className="space-y-4">
      <div className="flex justify-between">
        <button onClick={onBack} className="flex items-center gap-1 text-sm"><ArrowRight size={16} />رجوع</button>
        <button onClick={() => setDel(true)}><Trash2 size={18} className="text-red-500" /></button>
      </div>
      <h2 className="font-cairo font-extrabold text-xl">{ch.type === 'quit' ? '🛡' : '🌱'} {ch.title}</h2>
      <div className="grid grid-cols-2 gap-3">
        <div className="card text-center"><p className="text-3xl font-cairo font-extrabold text-emerald">{n(s.current)}</p><p className="text-xs">سلسلة الصمود الحالية</p></div>
        <div className="card text-center"><p className="text-3xl font-cairo font-extrabold text-gold">{n(s.longest)}</p><p className="text-xs">أطول سلسلة صمود</p></div>
      </div>
      <div className="card text-center">
        <p className="text-xs text-gold font-bold mb-1">زاد الطريق</p>
        <p className="quran text-xl leading-9">{verse}</p>
      </div>
      <div className="grid grid-cols-7 gap-2">
        {Array.from({ length: ch.duration }, (_, i) => {
          const d = new Date(new Date(ch.start_date + 'T00:00:00').getTime() + i * DAY)
          const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
          const past = d <= today0(), rel = s.relapseSet.has(key)
          return (
            <button key={i} onClick={() => { setNoteDay(i + 1); setNote(notes[i + 1] || '') }}
              className={`aspect-square rounded-lg text-xs font-bold relative ${rel ? 'bg-red-400 text-white' : past ? 'bg-emerald text-white' : 'bg-slate-200 dark:bg-slate-700'}`}>
              {n(i + 1)}{notes[i + 1] && <span className="absolute top-0.5 left-1 text-[8px]">●</span>}
            </button>
          )
        })}
      </div>
      <button className="btn-ghost w-full flex items-center justify-center gap-2" onClick={() => setRelapse(true)}><HeartHandshake size={16} />تسجيل تعثّر / تجديد العهد</button>
      <button className="btn w-full flex items-center justify-center gap-2"
        onClick={() => shareCard({ title: ch.title, lines: [`سلسلة الصمود: ${n(s.current)} يوماً`, `أطول سلسلة: ${n(s.longest)} يوماً`] })}><Share2 size={16} />مشاركة إنجازي</button>

      {relapse && (
        <Modal onClose={() => setRelapse(false)}>
          <p className="quran text-xl text-center leading-9">﴿قُلْ يَا عِبَادِيَ الَّذِينَ أَسْرَفُوا عَلَىٰ أَنفُسِهِمْ لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ﴾</p>
          <p className="text-center text-sm mt-1 text-slate-500">الزمر: 53</p>
          <p className="text-center mt-3">لا بأس{nick ? ` يا ${nick}` : ''}، العبرة بالعودة. جدّد عهدك وابدأ من جديد بقلب مطمئن.</p>
          <button className="btn w-full mt-4" onClick={doRelapse}>تجديد العهد</button>
        </Modal>
      )}
      {noteDay && (
        <Modal onClose={() => setNoteDay(null)}>
          <h3 className="font-bold mb-2">ملاحظة اليوم {n(noteDay)}</h3>
          <textarea className="input" rows="4" value={note} onChange={(e) => setNote(e.target.value)} />
          <button className="btn w-full mt-3" onClick={saveNote}>حفظ</button>
        </Modal>
      )}
      {del && (
        <Modal onClose={() => setDel(false)}>
          <p className="text-center font-bold">هل تريد حذف هذا التحدي نهائياً؟</p>
          <div className="flex gap-2 mt-4">
            <button className="btn-ghost flex-1" onClick={() => setDel(false)}>إلغاء</button>
            <button className="btn flex-1 !bg-red-500" onClick={remove}>حذف</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
