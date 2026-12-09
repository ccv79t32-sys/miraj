import { useMemo } from 'react'
import { Coordinates, CalculationMethod, PrayerTimes } from 'adhan'

export function timesFor(date, city, offset = 0) {
  const lat = city?.lat ?? 35.9306
  const lng = city?.lng ?? 36.6339
  const params = CalculationMethod.MuslimWorldLeague()
  const pt = new PrayerTimes(new Coordinates(lat, lng), date, params)
  const add = (d) => new Date(d.getTime() + (offset || 0) * 60000)
  return {
    fajr: add(pt.fajr), sunrise: add(pt.sunrise), dhuhr: add(pt.dhuhr),
    asr: add(pt.asr), maghrib: add(pt.maghrib), isha: add(pt.isha)
  }
}

export const LABELS = {
  fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر',
  asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء'
}

export function nextPrayer(now, city, offset = 0) {
  const today = timesFor(now, city, offset)
  for (const k of ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']) {
    if (today[k] > now) return { key: k, time: today[k] }
  }
  const tm = new Date(now); tm.setDate(tm.getDate() + 1)
  return { key: 'fajr', time: timesFor(tm, city, offset).fajr }
}

export function useTimetable(start, city, offset = 0) {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth()
  const lat = city?.lat ?? 35.9306
  const lng = city?.lng ?? 36.6339

  return useMemo(() => {
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    return Array.from({ length: daysInMonth }, (_, i) => {
      const d = new Date(year, month, i + 1)
      return { day: i + 1, date: d, ...timesFor(d, { lat, lng }, offset) }
    })
  }, [year, month, lat, lng, offset])
}
