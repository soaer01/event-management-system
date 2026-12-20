/* Calendar export.
 *
 * A plan is only useful once it is in everyone's calendar, so the chosen event
 * is written as an .ics file the browser downloads. No library: RFC 5545 is
 * strict but small, and the fiddly parts are escaping and line folding.
 */

const pad = (n) => String(n).padStart(2, '0');

/** RFC 5545 wants UTC timestamps as 20270114T193000Z. */
export function toICSDate(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) throw new Error('That is not a usable date.');
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T` +
         `${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}

/** Commas, semicolons, backslashes and newlines all mean something in a value. */
export function escapeText(value = '') {
  return String(value)
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/** Lines must be at most 75 octets; continuations start with one space. */
export function fold(line) {
  if (line.length <= 75) return line;
  const parts = [line.slice(0, 75)];
  let rest = line.slice(75);
  while (rest.length > 74) {
    parts.push(` ${rest.slice(0, 74)}`);
    rest = rest.slice(74);
  }
  if (rest) parts.push(` ${rest}`);
  return parts.join('\r\n');
}

export function buildICS(event, { planName = 'Outing', organiser = '' } = {}) {
  if (!event?.startsAt) throw new Error('The event needs a start time before it can go in a calendar.');
  const start = new Date(event.startsAt);
  const end = event.endsAt ? new Date(event.endsAt) : new Date(start.getTime() + 3 * 60 * 60 * 1000);
  const where = [event.venue, event.city, event.country].filter(Boolean).join(', ');
  const description = [
    planName && `Part of: ${planName}`,
    organiser && `Planned by ${organiser}`,
    event.url && `Tickets: ${event.url}`,
    event.priceText && `Around ${event.priceText}`,
  ].filter(Boolean).join('\n');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Outing Planner//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${event.id || Math.random().toString(36).slice(2)}@outing-planner`,
    `DTSTAMP:${toICSDate(new Date())}`,
    `DTSTART:${toICSDate(start)}`,
    `DTEND:${toICSDate(end)}`,
    `SUMMARY:${escapeText(event.name)}`,
    where && `LOCATION:${escapeText(where)}`,
    description && `DESCRIPTION:${escapeText(description)}`,
    event.url && `URL:${escapeText(event.url)}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT2H',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeText(event.name)} starts in two hours`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean);

  return lines.map(fold).join('\r\n') + '\r\n';
}

export function downloadICS(event, options) {
  const blob = new Blob([buildICS(event, options)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(event.name || 'event').replace(/[^\w\- ]+/g, '').slice(0, 60) || 'event'}.ics`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
