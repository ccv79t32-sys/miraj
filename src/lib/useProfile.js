import { useEffect, useState, useCallback, useRef } from 'react'
import { supabase } from './supabase'
import { genCode, CITIES } from './utils'

const DEFAULT = {
  nickname: '', tasbeeh_total: 0, khatma_completed_days: [],
  custom_ramadan_tasks: [], khatma_target: 1, city: CITIES[0], prayer_offset: 0
}

export function useProfile() {
  const [code, setCode] = useState(() => localStorage.getItem('miraj_code'))
  const [profile, setProfile] = useState(() => {
    try { return { ...DEFAULT, ...JSON.parse(localStorage.getItem('miraj_profile') || '{}') } } catch { return DEFAULT }
  })
  const timer = useRef(null)

  useEffect(() => {
    (async () => {
      let c = code
      if (!c) { c = genCode(); localStorage.setItem('miraj_code', c); setCode(c) }
      try {
        const { data } = await supabase.from('profiles').select('*').eq('recovery_code', c).maybeSingle()
        if (data) {
          const merged = { ...DEFAULT, ...data }
          setProfile(merged)
          localStorage.setItem('miraj_profile', JSON.stringify(merged))
        } else {
          await supabase.from('profiles').insert({ recovery_code: c })
        }
      } catch { /* offline */ }
    })()
    // eslint-disable-next-line
  }, [code])

  const update = useCallback((patch) => {
    setProfile((p) => {
      const next = { ...p, ...patch }
      localStorage.setItem('miraj_profile', JSON.stringify(next))
      clearTimeout(timer.current)
      timer.current = setTimeout(async () => {
        try { await supabase.from('profiles').update(patch).eq('recovery_code', localStorage.getItem('miraj_code')) } catch { /* offline */ }
      }, 600)
      return next
    })
  }, [])

  const restore = async (newCode) => {
    const c = newCode.trim().toUpperCase()
    const { data } = await supabase.from('profiles').select('recovery_code').eq('recovery_code', c).maybeSingle()
    if (!data) return false
    localStorage.setItem('miraj_code', c)
    setCode(c)
    return true
  }

  return { code, profile, update, restore }
}
