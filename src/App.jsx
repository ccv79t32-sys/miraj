import React, { useEffect, useState } from 'react'
import { Moon, Sun, Menu, Home as HomeIcon, BookOpen, Flame, X, Copy, MessageCircle, Send, MapPin } from 'lucide-react'
import { supabase } from './lib/supabase'
import { useProfile } from './lib/useProfile'
import { CITIES, n } from './lib/utils'
import Home from './tabs/Home'
import Plan from './tabs/Plan'
import Thabat from './tabs/Thabat'

export default function App() {
  const { code, profile, update, restore } = useProfile()
  const [dark, setDark] = useState(() => localStorage.getItem('miraj_dark') === '1')
  const [tab, setTab] = useState('home')
  const [drawer, setDrawer] = useState(false)
  const [config, setConfig] = useState(() => {
    try { return JSON.parse(localStorage.getItem('miraj_config') || '{}') } catch { return {} }
  })

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('miraj_dark', dark ? '1' : '0')
  }, [dark])

  useEffect(() => {
    (async () => {
      try {
        const { data } = await supabase.from('app_config').select('*')
        if (!data) return
        const obj = {}
        data.forEach((r) => { obj[r.key] = r.value })
        setConfig(obj)
        localStorage.setItem('miraj_config', JSON.stringify(obj))
      } catch { /* offline */ }
    })()
  }, [])

  const tabs = [
    { id: 'home', label: 'الرئيسية', Icon: HomeIcon },
    { id: 'plan', label: 'خطتي وختمتي', Icon: BookOpen },
    { id: 'thabat', label: 'خطوة وثبات', Icon: Flame }
  ]

  return (
    <div className="min-h-screen pb-24 font-tajawal">
      <header className="sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-teal dark:bg-night text-white border-b border-white/10">
        <button onClick={() => setDrawer(true)} aria-label="القائمة"><Menu /></button>
        <h1 className="font-cairo font-extrabold text-xl text-warm">مِعراج</h1>
        <button onClick={() => setDark(!dark)} aria-label="الوضع">{dark ? <Sun /> : <Moon />}</button>
      </header>

      <main className="max-w-md mx-auto p-4">
        {tab === 'home' && <Home profile={profile} update={update} config={config} />}
        {tab === 'plan' && <Plan profile={profile} update={update} />}
        {tab === 'thabat' && <Thabat profile={profile} code={code} />}
      </main>

      <nav className="fixed bottom-0 inset-x-0 z-30 bg-white dark:bg-card border-t border-slate-200 dark:border-slate-700 flex">
        {tabs.map(({ id, label, Icon }) => (
          <button key={id} onClick={() => setTab(id)}
            className={`flex-1 py-3 flex flex-col items-center text-xs font-bold ${tab === id ? 'text-teal dark:text-emerald' : 'text-slate-400'}`}>
            <Icon size={22} />{label}
          </button>
        ))}
      </nav>

      {drawer && <Drawer onClose={() => setDrawer(false)} {...{ code, profile, update, restore, config }} />}
    </div>
  )
}

function Drawer({ onClose, code, profile, update, restore, config }) {
  const [nick, setNick] = useState(profile.nickname || '')
  const [rcode, setRcode] = useState('')
  const [msg, setMsg] = useState('')
  const [suggest, setSuggest] = useState('')
  const flash = (t) => { setMsg(t); setTimeout(() => setMsg(''), 2500) }

  const useGPS = () => {
    navigator.geolocation?.getCurrentPosition(
      (p) => update({ city: { name: 'موقعي الحالي', lat: p.coords.latitude, lng: p.coords.longitude } }),
      () => flash('تعذّر تحديد الموقع')
    )
  }

  const sendSuggestion = async () => {
    if (!suggest.trim()) return
    const { error } = await supabase.from('feature_suggestions').insert({ content: suggest, recovery_code: code })
    if (error) flash('تعذّر الإرسال'); else { setSuggest(''); flash('جزاك الله خيراً، وصل اقتراحك') }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50" onClick={onClose}>
      <aside className="absolute right-0 top-0 h-full w-80 max-w-[90%] bg-white dark:bg-night overflow-y-auto p-5 space-y-6"
        onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center">
          <h2 className="font-cairo font-bold text-lg">القائمة</h2>
          <button onClick={onClose}><X /></button>
        </div>
        {msg && <p className="text-center text-sm text-gold font-bold">{msg}</p>}

        <section className="space-y-3">
          <h3 className="font-bold text-teal dark:text-emerald">حسابي وإعداداته</h3>
          <input className="input" placeholder="الاسم أو اللقب" value={nick} onChange={(e) => setNick(e.target.value)} />
          <button className="btn w-full" onClick={() => { update({ nickname: nick }); flash('تم الحفظ') }}>حفظ اللقب</button>

          <div className="card flex items-center justify-between">
            <div><p className="text-xs text-slate-500">كود الاسترجاع</p><p className="font-bold tracking-wider">{code}</p></div>
            <button onClick={() => { navigator.clipboard.writeText(code); flash('تم النسخ') }}><Copy size={18} /></button>
          </div>
          <div className="flex gap-2">
            <input className="input" dir="ltr" placeholder="MRJ-0000" value={rcode} onChange={(e) => setRcode(e.target.value)} />
            <button className="btn" onClick={async () => { (await restore(rcode)) ? location.reload() : flash('الكود غير صحيح') }}>استرجاع</button>
          </div>
          <button className="btn-ghost w-full" onClick={() => supabase.auth.signInWithOAuth({ provider: 'google' })}>ربط الحساب مع Google</button>

          <label className="text-sm font-bold flex items-center gap-1"><MapPin size={16} />المدينة</label>
          <select className="input dark:bg-card" value={profile.city?.name}
            onChange={(e) => update({ city: CITIES.find((c) => c.name === e.target.value) || profile.city })}>
            {!CITIES.find((c) => c.name === profile.city?.name) && <option>{profile.city?.name}</option>}
            {CITIES.map((c) => <option key={c.name}>{c.name}</option>)}
          </select>
          <button className="btn-ghost w-full" onClick={useGPS}>استخدام موقعي (GPS)</button>

          <label className="text-sm font-bold">تعديل الأوقات (دقائق): {n(profile.prayer_offset)}</label>
          <input type="range" min="-5" max="5" value={profile.prayer_offset} className="w-full accent-teal"
            onChange={(e) => update({ prayer_offset: Number(e.target.value) })} />
        </section>

        <section className="space-y-2">
          <h3 className="font-bold text-teal dark:text-emerald">اقتراح ميزات</h3>
          <textarea className="input" rows="3" value={suggest} onChange={(e) => setSuggest(e.target.value)} placeholder="اكتب اقتراحك..." />
          <button className="btn w-full" onClick={sendSuggestion}>إرسال</button>
        </section>

        <section className="space-y-2">
          <h3 className="font-bold text-teal dark:text-emerald">تواصل معنا</h3>
          {config.whatsapp_number && (
            <a className="btn-ghost flex items-center justify-center gap-2" target="_blank" rel="noreferrer"
              href={`https://wa.me/${String(config.whatsapp_number).replace(/\D/g, '')}`}><MessageCircle size={18} />واتساب</a>
          )}
          {config.telegram_username && (
            <a className="btn-ghost flex items-center justify-center gap-2" target="_blank" rel="noreferrer"
              href={`https://t.me/${String(config.telegram_username).replace('@', '')}`}><Send size={18} />تلغرام</a>
          )}
        </section>

        <p className="text-center text-xs text-slate-400">الإصدار {config.app_version || '1.0.0'}</p>
      </aside>
    </div>
  )
}
