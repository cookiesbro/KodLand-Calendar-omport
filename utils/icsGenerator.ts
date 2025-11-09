import { ScheduleEvent } from '../types';

/**
 * Converts an ISO 8601 string (e.g., "2024-09-21T09:00:00") to
 * an iCalendar-compatible UTC format (e.g., "20240921T090000Z").
 * @param isoDateString - The ISO 8601 date string.
 * @returns The formatted date string for .ics files.
 */
const formatIcsDateTime = (isoDateString: string): string => {
  const date = new Date(isoDateString);
  if (isNaN(date.getTime())) {
    console.error(`Invalid date string for ICS conversion: ${isoDateString}`);
    return '';
  }
  return date.getUTCFullYear() +
    ('0' + (date.getUTCMonth() + 1)).slice(-2) +
    ('0' + date.getUTCDate()).slice(-2) +
    'T' +
    ('0' + date.getUTCHours()).slice(-2) +
    ('0' + date.getUTCMinutes()).slice(-2) +
    ('0' + date.getUTCSeconds()).slice(-2) +
    'Z';
};

/**
 * Converts a date string (e.g., "2024-09-21") to an iCalendar date format (e.g., "20240921").
 * @param dateString - The date string in YYYY-MM-DD format.
 * @returns The formatted date string for .ics files.
 */
const formatIcsDate = (dateString: string): string => {
    return dateString.replace(/-/g, '');
};


export function generateIcsContent(events: ScheduleEvent[]): string {
  const calendarLines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ScheduleExtractor//EN',
  ];

  events.forEach((event, index) => {
    const dtstamp = formatIcsDateTime(new Date().toISOString());
    const uid = `${dtstamp}-${index}@scheduleextractor.app`;
    const isAllDay = !event.dtstart.includes('T');

    calendarLines.push('BEGIN:VEVENT');
    calendarLines.push(`UID:${uid}`);
    calendarLines.push(`DTSTAMP:${dtstamp}`);
    
    if (isAllDay) {
        // For all-day events, DTEND must be the day AFTER the event ends.
        const startDate = new Date(event.dtstart);
        const endDate = new Date(startDate);
        endDate.setDate(endDate.getDate() + 1);
        const endDateString = endDate.toISOString().split('T')[0];

        calendarLines.push(`DTSTART;VALUE=DATE:${formatIcsDate(event.dtstart)}`);
        calendarLines.push(`DTEND;VALUE=DATE:${formatIcsDate(endDateString)}`);
    } else {
        calendarLines.push(`DTSTART:${formatIcsDateTime(event.dtstart)}`);
        calendarLines.push(`DTEND:${formatIcsDateTime(event.dtend)}`);
    }

    calendarLines.push(`SUMMARY:${event.summary}`);
    if (event.location) {
      calendarLines.push(`LOCATION:${event.location}`);
    }
    if (event.description) {
      calendarLines.push(`DESCRIPTION:${event.description}`);
    }
    calendarLines.push('END:VEVENT');
  });

  calendarLines.push('END:VCALENDAR');

  return calendarLines.join('\r\n');
}