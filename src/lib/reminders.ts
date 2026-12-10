// Calendar reminders: a downloadable .ics with a repeating event and an alarm.
// Opening it on a phone adds it to the phone's calendar, which then notifies on time.
const pad = (n: number) => String(n).padStart(2, '0')
const stamp = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`
const esc = (s: string) => s.replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n')
const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']

export function reminderIcs(o: { title: string; note: string; first: Date; hour: number; minute: number; weekly: boolean; url: string }) {
  const start = new Date(o.first); start.setHours(o.hour, o.minute, 0, 0)
  if (start < new Date()) start.setDate(start.getDate() + (o.weekly ? 7 : 1))
  const end = new Date(start.getTime() + 10 * 60000)
  const uid = `${Date.now()}-${Math.random().toString(36).slice(2)}@weighin`
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Weighin//Reminders//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT', `UID:${uid}`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`,
    o.weekly ? `RRULE:FREQ=WEEKLY;BYDAY=${BYDAY[start.getDay()]}` : 'RRULE:FREQ=DAILY',
    `SUMMARY:${esc(o.title)}`, `DESCRIPTION:${esc(o.note + '\n' + o.url)}`, `URL:${o.url}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(o.title)}`, 'TRIGGER:PT0M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n')
}

export function downloadIcs(name: string, ics: string) {
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }))
  const a = document.createElement('a'); a.href = url; a.download = name
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}
