import React, { useEffect, useState } from 'react'
import { Share2, Copy, Sunrise, Sunset, CircleDot, MapPin } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { n, pad, fmtTime, RAMADAN_START, shareCard, Modal } from '../lib/utils'
import { nextPrayer, useTimetable, LABELS } from '../lib/usePrayer'

const PHRASES = ['سبحان الله', 'الحمد لله', 'لا إله إلا الله', 'الله أكبر', 'أستغفر الله', 'اللهم صلِّ على محمد']

export default function Home({ profile, update, config }) {
  const [now, setNow] = useState(new Date())
  const [adhkarOpen, setAdhkarOpen] = useState(false)
  const [tasbeehOpen, setTasbeehOpen] = useState(false)
  const table = useTimetable(RAMADAN_START, profile.city, profile.prayer_offset)

  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t) }, [])

  const np = nextPrayer(now, profile.city, profile.prayer_offset)
  const diff = Math.max(0, Math.floor((np.time - now) / 1000))
  const hh = Math.floor(diff / 3600), mm = Math.floor((diff % 3600) / 60), ss = diff % 60
  const isMorning = now.getHours() >= 3 && now.getHours() < 15
  const name = profile.nickname ? ` يا ${profile.nickname}` : ''
  const doneDays = (profile.khatma_completed_days || []).length
  const tasks = profile.custom_ramadan_tasks || []
  const doneTasks = tasks.filter((t) => t.done).length

  const copyInspo = () => {
    const t = `${config.inspiration_title || ''}\n${config.inspiration_content || ''}`
    if (navigator.share) navigator.share({ text: t }).catch(() => { }); else navigator.clipboard.writeText(t)
  }

  const duas = (() => { try { return Array.isArray(config.last_ten_duas) ? config.last_ten_duas : JSON.parse(config.last_ten_duas || '[]') } catch { return [] } })()

  return (
    <div className="space-y-4">
      <section className="rounded-3xl p-5 text-white bg-gradient-to-br from-teal to-teal-light dark:from-emerald/30 dark:to-night border border-white/10">
        <p className="font-bold">طاب يومك{name}</p>
        <p className="text-xs opacity-80 flex items-center gap-1 mt-1"><MapPin size={12} />{profile.city?.name}</p>
        <p className="mt-4 text-sm">
          {np.key === 'fajr' ? 'الإمساك / الفجر' : np.key === 'maghrib' ? 'الإفطار / المغرب' : LABELS[np.key]} بعد
        </p>
        <p className="text-4xl font-cairo font-extrabold tracking-widest text-warm" dir="ltr">{pad(hh)}:{pad(mm)}:{pad(ss)}</p>
        <p className="text-xs opacity-80 mt-1">{fmtTime(np.time)}</p>
      </section>

      <section className="card">
        <h3 className="font-bold text-gold mb-1">نفحة اليوم</h3>
        <p className="font-bold">{config.inspiration_title || 'نفحة اليوم'}</p>
        <p className="text-sm mt-1 leading-7">{config.inspiration_content || 'تتحدّث هذه البطاقة عند الاتصال بالإنترنت.'}</p>
        <button className="mt-2 text-teal dark:text-emerald flex items-center gap-1 text-sm font-bold" onClick={copyInspo}>
          <Share2 size={14} />نسخ / مشاركة
        </button>
      </section>

      {String(config.is_last_ten_days) === 'true' && (
        <section className="card border-gold/50">
          <h3 className="font-bold text-gold mb-2">زاد العشر الأواخر</h3>
          <ul className="space-y-2 text-sm leading-7 quran">{duas.map((d, i) => <li key={i}>• {d}</li>)}</ul>
        </section>
      )}

      <div className="grid grid-cols-2 gap-3">
        <button className="card text-center font-bold" onClick={() => setAdhkarOpen(true)}>
          {isMorning ? <Sunrise className="mx-auto text-gold" /> : <Sunset className="mx-auto text-gold" />}
          <span className="block mt-1">{isMorning ? 'أذكار الصباح' : 'أذكار المساء'}</span>
        </button>
        <button className="card text-center font-bold" onClick={() => setTasbeehOpen(true)}>
          <CircleDot className="mx-auto text-teal dark:text-emerald" />
          <span className="block mt-1">السبحة الرقمية</span>
        </button>
      </div>

      <section className="card">
        <h3 className="font-bold mb-2">ملخص اليوم</h3>
        <p className="text-sm">أيام الختمة المنجزة: {n(doneDays)} / 30</p>
        <p className="text-sm">مهام خطتي: {n(doneTasks)} / {n(tasks.length)}</p>
        <p className="text-sm">إجمالي التسبيح: {n(profile.tasbeeh_total || 0)}</p>
        <button className="btn mt-3 w-full flex items-center justify-center gap-2"
          onClick={() => shareCard({ title: 'إنجازي في رمضان', lines: [`أيام الختمة: ${n(doneDays)} / 30`, `المهام المنجزة: ${n(doneTasks)}`, `التسبيح: ${n(profile.tasbeeh_total || 0)}`] })}>
          <Share2 size={16} />مشاركة بطاقة إنجازي
        </button>
      </section>

      <section className="card overflow-x-auto">
        <h3 className="font-bold mb-2">مواقيت الصلاة الشهرية </h3>
        <table className="w-full text-xs text-center min-w-[420px]">
          <thead className="text-gold">
            <tr><th>اليوم</th><th>الفجر</th><th>الشروق</th><th>الظهر</th><th>العصر</th><th>المغرب</th><th>العشاء</th></tr>
          </thead>
          <tbody>
            {table.map((r) => (
              <tr key={r.day} className={`border-t border-slate-100 dark:border-slate-700 ${r.day === new Date().getDate() ? 'bg-slate-200/80 dark:bg-slate-900/75 font-bold' : ''}`}>
                <td className="py-1 font-bold">{r.day}</td>
                {['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].map((k) => <td key={k}>{fmtTime(r[k]).replace(/ [صم]/, '')}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {adhkarOpen && <AdhkarModal morning={isMorning} onClose={() => setAdhkarOpen(false)} />}
      {tasbeehOpen && <TasbeehModal profile={profile} update={update} onClose={() => setTasbeehOpen(false)} />}
    </div>
  )
}

function AdhkarModal({ morning, onClose }) {
  const [items, setItems] = useState([])
  const [counts, setCounts] = useState({})
  const cat = morning ? 'morning' : 'evening'

  useEffect(() => {
    const key = 'miraj_adhkar'
    const cached = JSON.parse(localStorage.getItem(key) || '[]')
    setItems(cached.filter((x) => x.category === cat))
    supabase.from('adhkar').select('*').order('id').then(({ data }) => {
      if (data?.length) { localStorage.setItem(key, JSON.stringify(data)); setItems(data.filter((x) => x.category === cat)) }
    })
  }, [cat])

  return (
    <Modal onClose={onClose}>
      <h3 className="font-cairo font-bold text-lg mb-3">{morning ? 'أذكار الصباح' : 'أذكار المساء'}</h3>
      {items.length === 0 && <p className="text-sm text-slate-500">لا توجد أذكار محفوظة بعد، اتصل بالإنترنت لأول مرة.</p>}
      <div className="space-y-3">
        {items.map((it) => {
          const total = it.count || 1, c = counts[it.id] || 0, done = c >= total
          return (
            <button key={it.id} onClick={() => !done && setCounts({ ...counts, [it.id]: c + 1 })}
              className={`card w-full text-right ${done ? 'opacity-50' : ''}`}>
              <p className="quran text-lg leading-8">{it.text}</p>
              <p className="text-xs text-gold mt-2 font-bold">{n(c)} / {n(total)}</p>
            </button>
          )
        })}
      </div>
    </Modal>
  )
}

function TasbeehModal({ profile, update, onClose }) {
  const [i, setI] = useState(0)
  const [c, setC] = useState(0)
  const tap = () => { setC(c + 1); update({ tasbeeh_total: (profile.tasbeeh_total || 0) + 1 }); navigator.vibrate?.(15) }
  return (
    <Modal onClose={onClose}>
      <h3 className="font-cairo font-bold text-lg text-center mb-3">السبحة الرقمية</h3>
      <div className="flex flex-wrap gap-2 justify-center mb-4">
        {PHRASES.map((p, idx) => (
          <button key={p} onClick={() => { setI(idx); setC(0) }}
            className={`text-xs px-3 py-1 rounded-full border ${i === idx ? 'bg-teal text-white border-teal' : 'border-slate-300 dark:border-slate-600'}`}>{p}</button>
        ))}
      </div>
      <p className="text-center quran text-2xl mb-3">{PHRASES[i]}</p>
      <button onClick={tap}
        className="mx-auto block w-48 h-48 rounded-full border-8 border-gold bg-gradient-to-br from-teal to-teal-light text-white text-5xl font-cairo font-extrabold active:scale-95 transition">
        {n(c)}
      </button>
      <p className="text-center text-sm mt-3">الإجمالي: {n(profile.tasbeeh_total || 0)}</p>
      <button className="btn-ghost w-full mt-3" onClick={() => setC(0)}>إعادة التصفير</button>
    </Modal>
  )
}
