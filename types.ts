
export interface ScheduleEvent {
  summary: string;      // Event title
  dtstart: string;      // ISO 8601 start time (e.g., "2024-09-21T09:00:00")
  dtend: string;        // ISO 8601 end time (e.g., "2024-09-21T10:30:00")
  location?: string;    // Optional event location
  description?: string; // Optional event description
}
