import React from 'react';
import { ScheduleEvent } from '../types';

interface ScheduleViewProps {
  events: ScheduleEvent[];
}

const formatDate = (isoString: string): { text: string, isAllDay: boolean } => {
    try {
        const isAllDay = !isoString.includes('T');
        const date = new Date(isoString);

        if (isAllDay) {
            // For all-day events, we need to adjust for timezone to show the correct date
            const userTimezoneOffset = date.getTimezoneOffset() * 60000;
            const adjustedDate = new Date(date.getTime() + userTimezoneOffset);
            return {
                text: adjustedDate.toLocaleDateString(undefined, {
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                }),
                isAllDay: true,
            };
        }

        return {
            text: date.toLocaleString(undefined, {
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
                hour12: true,
            }),
            isAllDay: false,
        };
    } catch {
        return { text: "Invalid Date", isAllDay: false };
    }
}

const ScheduleView: React.FC<ScheduleViewProps> = ({ events }) => {
  return (
    <div className="w-full h-full max-h-96 overflow-y-auto pr-2">
      <ul className="space-y-3">
        {events.map((event, index) => {
          const formattedStart = formatDate(event.dtstart);
          const formattedEnd = formatDate(event.dtend);

          return (
            <li key={index} className="bg-slate-800 p-3 rounded-md border border-slate-700 hover:bg-slate-700/50 transition-colors">
              <p className="font-semibold text-purple-300 truncate">{event.summary}</p>
              <div className="text-sm text-slate-400 mt-1 space-y-1">
                {formattedStart.isAllDay ? (
                  <p>
                    <strong>Date:</strong> {formattedStart.text} <span className="text-cyan-400 font-medium">(All Day)</span>
                  </p>
                ) : (
                  <>
                    <p>
                      <strong>Start:</strong> {formattedStart.text}
                    </p>
                    <p>
                      <strong>End:</strong> {formattedEnd.text}
                    </p>
                  </>
                )}
                {event.location && (
                  <p className="truncate">
                    <strong>Location:</strong> {event.location}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default ScheduleView;