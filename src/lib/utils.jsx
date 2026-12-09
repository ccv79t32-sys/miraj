export const n = (v) => Number(v).toLocaleString('en-US', { useGrouping: false })

export const fmtTime = (d) =>
  d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true, numberingSystem: 'latn' })
    .replace('AM', 'ص').replace('PM', 'م')

export const pad = (v) => String(v).padStart(2, '0')

export const genCode = () => 'MRJ-' + Math.floor(1000 + Math.random() * 9000)

export const CITIES = [
  { name: 'إدلب، سوريا', lat: 35.9306, lng: 36.6339 },
  { name: 'دمشق، سوريا', lat: 33.5138, lng: 36.2765 },
  { name: 'حلب، سوريا', lat: 36.2021, lng: 37.1343 },
  { name: 'حمص، سوريا', lat: 34.7324, lng: 36.7137 },
  { name: 'اللاذقية، سوريا', lat: 35.5317, lng: 35.7926 },
  { name: 'إسطنبول، تركيا', lat: 41.0082, lng: 28.9784 },
  { name: 'غازي عنتاب، تركيا', lat: 37.0662, lng: 37.3833 },
  { name: 'الرياض، السعودية', lat: 24.7136, lng: 46.6753 },
  { name: 'مكة المكرمة، السعودية', lat: 21.3891, lng: 39.8579 },
  { name: 'القاهرة، مصر', lat: 30.0444, lng: 31.2357 },
  { name: 'عمّان، الأردن', lat: 31.9454, lng: 35.9284 },
  { name: 'بيروت، لبنان', lat: 33.8938, lng: 35.5018 },
  { name: 'برلين، ألمانيا', lat: 52.52, lng: 13.405 },
  { name: 'لندن، بريطانيا', lat: 51.5074, lng: -0.1278 }
]

// بداية رمضان المتوقعة (عدّلها حسب الرؤية)
export const RAMADAN_START = new Date(2027, 1, 8)

export function downloadICS(title, time) {
  const [h, m] = time.split(':')
  const now = new Date()
  const d = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Miraj//AR',
    'BEGIN:VEVENT', `UID:${Date.now()}@miraj`, `DTSTAMP:${d}T000000`,
    `DTSTART:${d}T${h}${m}00`, 'RRULE:FREQ=DAILY', `SUMMARY:${title}`,
    'END:VEVENT', 'END:VCALENDAR'
  ].join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))
  a.download = 'miraj-reminder.ics'
  a.click()
}

export async function shareCard({ title, lines, dark }) {
  const c = document.createElement('canvas')
  c.width = 1080; c.height = 1350
  const x = c.getContext('2d')
  const g = x.createLinearGradient(0, 0, 1080, 1350)
  g.addColorStop(0, '#0F766E'); g.addColorStop(1, '#064E3B')
  x.fillStyle = g; x.fillRect(0, 0, 1080, 1350)
  x.direction = 'rtl'; x.textAlign = 'center'
  x.fillStyle = '#F59E0B'; x.font = 'bold 110px Cairo, sans-serif'
  x.fillText('مِعراج', 540, 200)
  x.fillStyle = '#fff'; x.font = 'bold 64px Tajawal, sans-serif'
  x.fillText(title, 540, 420)
  x.font = '52px Tajawal, sans-serif'
  lines.forEach((l, i) => x.fillText(l, 540, 580 + i * 110))
  x.fillStyle = '#F59E0B'; x.font = '40px Tajawal, sans-serif'
  x.fillText('رفيقك في رحلة رمضان', 540, 1250)
  const blob = await new Promise((r) => c.toBlob(r, 'image/png'))
  const file = new File([blob], 'miraj.png', { type: 'image/png' })
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'مِعراج' }); return } catch { /* cancelled */ }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob); a.download = 'miraj.png'; a.click()
}

export function Modal({ children, onClose }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center" onClick={onClose}>
      <div className="bg-white dark:bg-card w-full max-w-md max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-5"
        onClick={(e) => e.stopPropagation()}>{children}</div>
    </div>
  )
}
