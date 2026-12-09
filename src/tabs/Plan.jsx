import React, { useState } from 'react'
import { Share2, Plus, Trash2, Pencil, Check } from 'lucide-react'
import { n, shareCard } from '../lib/utils'

const TOTAL = 604
const SUGGESTIONS = ['صلاة التراويح', 'ورد القرآن', 'صدقة اليوم', 'أذكار الصباح والمساء', 'قيام الليل', 'الدعاء عند الإفطار']

export function buildSchedule(khatmas, completed) {
  const total = TOTAL * khatmas
  const doneSet = new Set(completed)
  const remainingDays = []
  for (let d = 1; d <= 30; d++) if (!doneSet.has(d)) remainingDays.push(d)
  // الصفحات المنجزة تُحسب وفق الخطة الأصلية، والمتبقي يُوزع على الأيام غير المنجزة
  const base = total / 30
  let donePages = 0
  doneSet.forEach(() => { donePages += base })
  const left = Math.max(0, total - donePages)
  const per = remainingDays.length ? left / remainingDays.length : 0
  const rows = []
  let cursor = 0
  for (let d = 1; d <= 30; d++) {
    const size = doneSet.has(d) ? base : per
    const from = Math.floor(cursor) % TOTAL + 1
    cursor += size
    const toRaw = Math.max(Math.round(cursor), Math.round(cursor - size) + 1)
    const to = ((toRaw - 1) % TOTAL) + 1
    rows.push({ day: d, from, to, pages: Math.round(size) })
  }
  return rows
}

export default function Plan({ profile, update }) {
  const [sub, setSub] = useState('khatma')
  return (
    <div className="space-y-4">
      <div className="flex rounded-xl bg-slate-200 dark:bg-card p-1">
        {[['khatma', 'مُخطط الختمة الذكي'], ['plan', 'خطتي الرمضانية']].map(([id, l]) => (
          <button key={id} onClick={() => setSub(id)}
            className={`flex-1 py-2 rounded-lg text-sm font-bold ${sub === id ? 'bg-teal text-white' : ''}`}>{l}</button>
        ))}
      </div>
      {sub === 'khatma' ? <Khatma profile={profile} update={update} /> : <MyPlan profile={profile} update={update} />}
    </div>
  )
}

function Khatma({ profile, update }) {
  const [custom, setCustom] = useState('')
  const [redistribute, setRedistribute] = useState(false)
  const target = profile.khatma_target || 1
  const done = profile.khatma_completed_days || []
  const rows = buildSchedule(target, redistribute ? done : [])
  const staticRows = buildSchedule(target, [])
  const view = redistribute ? rows : staticRows
  const toggle = (d) => update({ khatma_completed_days: done.includes(d) ? done.filter((x) => x !== d) : [...done, d] })

  return (
    <div className="space-y-3">
      <div className="card">
        <p className="font-bold mb-2">عدد الختمات</p>
        <div className="flex gap-2 flex-wrap">
          {[1, 2, 3].map((k) => (
            <button key={k} onClick={() => update({ khatma_target: k })}
              className={`px-4 py-2 rounded-xl border ${target === k ? 'bg-teal text-white border-teal' : 'border-slate-300 dark:border-slate-600'}`}>{n(k)}</button>
          ))}
          <input className="input w-24" type="number" min="1" placeholder="مخصص" value={custom}
            onChange={(e) => { setCustom(e.target.value); const v = parseInt(e.target.value); if (v > 0) update({ khatma_target: v }) }} />
        </div>
        <p className="text-xs text-slate-500 mt-2">المصحف: {n(TOTAL)} صفحة · الورد اليومي ≈ {n(Math.ceil((TOTAL * target) / 30))} صفحة</p>
        <button className="btn-ghost w-full mt-3" onClick={() => setRedistribute(!redistribute)}>
          {redistribute ? 'العودة للخطة الأصلية' : 'إعادة توزيع المتبقي'}
        </button>
      </div>

      <div className="space-y-2">
        {view.map((r) => {
          const ok = done.includes(r.day)
          return (
            <button key={r.day} onClick={() => toggle(r.day)}
              className={`card w-full flex items-center justify-between ${ok ? 'border-emerald bg-emerald/10' : ''}`}>
              <span className="font-bold">اليوم {n(r.day)}</span>
              <span className="text-sm">صفحة {n(r.from)} إلى {n(r.to)}</span>
              <span className={`w-6 h-6 rounded-full border flex items-center justify-center ${ok ? 'bg-emerald text-white border-emerald' : 'border-slate-300'}`}>{ok && <Check size={14} />}</span>
            </button>
          )
        })}
      </div>

      <button className="btn w-full flex items-center justify-center gap-2"
        onClick={() => shareCard({ title: 'ختمة القرآن', lines: [`الأيام المنجزة: ${n(done.length)} / 30`, `عدد الختمات: ${n(target)}`] })}>
        <Share2 size={16} />مشاركة إنجاز الختمة
      </button>
    </div>
  )
}

function MyPlan({ profile, update }) {
  const tasks = profile.custom_ramadan_tasks || []
  const [text, setText] = useState('')
  const [editing, setEditing] = useState(null)
  const save = (list) => update({ custom_ramadan_tasks: list })
  const add = (t) => { if (!t.trim()) return; save([...tasks, { id: Date.now(), title: t.trim(), done: false }]); setText('') }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <input className="input" placeholder="أضف هدفاً تعبدياً..." value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add(text)} />
        <button className="btn" onClick={() => add(text)}><Plus size={18} /></button>
      </div>
      <div className="flex flex-wrap gap-2">
        {SUGGESTIONS.map((s) => <button key={s} onClick={() => add(s)} className="text-xs px-3 py-1 rounded-full border border-gold text-gold">+ {s}</button>)}
      </div>
      {tasks.map((t) => (
        <div key={t.id} className="card flex items-center gap-3">
          <button onClick={() => save(tasks.map((x) => x.id === t.id ? { ...x, done: !x.done } : x))}
            className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 ${t.done ? 'bg-emerald text-white border-emerald' : 'border-slate-300'}`}>{t.done && <Check size={14} />}</button>
          {editing === t.id ? (
            <input className="input" autoFocus defaultValue={t.title}
              onBlur={(e) => { save(tasks.map((x) => x.id === t.id ? { ...x, title: e.target.value } : x)); setEditing(null) }} />
          ) : <span className={`flex-1 ${t.done ? 'line-through opacity-50' : ''}`}>{t.title}</span>}
          <button onClick={() => setEditing(t.id)}><Pencil size={16} /></button>
          <button onClick={() => save(tasks.filter((x) => x.id !== t.id))}><Trash2 size={16} className="text-red-500" /></button>
        </div>
      ))}
    </div>
  )
}
