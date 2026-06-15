import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Video, Calendar as CalendarIcon, Check } from 'lucide-react';

export default function MonthlyCalendar({ meetings, handleRSVP, canManageMeetings, startEditMeeting, handleDeleteMeeting }) {
  const [currentDate, setCurrentDate] = useState(new Date());

  const getDaysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year, month) => new Date(year, month, 1).getDay();

  const prevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);

  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const blanks = Array.from({ length: firstDay }, (_, i) => <div key={`blank-${i}`} className="p-2 border border-zinc-900/50 bg-zinc-950/20 rounded-lg min-h-[100px]"></div>);
  
  const daySquares = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const dayMeetings = meetings.filter(m => m.date.startsWith(dateStr));
    const isToday = new Date().toISOString().split('T')[0] === dateStr;

    return (
      <div key={day} className={`p-2 border rounded-lg min-h-[120px] transition-all flex flex-col gap-1.5 ${isToday ? 'border-green-500/50 bg-green-500/5' : 'border-zinc-900 bg-zinc-950 hover:border-zinc-700'}`}>
        <span className={`text-xs font-mono font-bold ${isToday ? 'text-green-400' : 'text-zinc-500'}`}>{day}</span>
        <div className="flex flex-col gap-1 overflow-y-auto max-h-[80px] hide-scrollbar">
          {dayMeetings.map(m => {
            const isVirt = m.location?.toLowerCase().includes("virtual") || m.location?.toLowerCase().includes("discord") || m.location?.toLowerCase().includes("teams");
            return (
              <div key={m.id} className={`p-1.5 rounded text-left border ${isVirt ? 'bg-blue-900/20 border-blue-500/30 text-blue-400' : 'bg-green-900/20 border-green-500/30 text-green-400'}`}>
                <div className="text-[9px] font-bold uppercase truncate leading-tight" title={m.title}>{m.time} - {m.title}</div>
                <div className="flex justify-between items-center mt-1">
                  <span className="text-[8px] font-mono opacity-80 uppercase">{m.user_rsvp_status === 'attending' ? 'RSVP: YES' : 'RSVP: NO'}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  });

  return (
    <div className="flex flex-col w-full">
      <div className="flex justify-between items-center mb-4 bg-zinc-955 border border-zinc-900 p-3 rounded-xl">
        <button onClick={prevMonth} className="p-1 hover:text-white text-zinc-500"><ChevronLeft size={20} /></button>
        <h3 className="text-lg font-black uppercase text-white font-zentry tracking-widest">{monthNames[month]} {year}</h3>
        <button onClick={nextMonth} className="p-1 hover:text-white text-zinc-500"><ChevronRight size={20} /></button>
      </div>

      <div className="grid grid-cols-7 gap-2 mb-2">
        {days.map(d => (
          <div key={d} className="text-center text-[10px] font-mono uppercase text-zinc-500 font-bold">{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-2">
        {blanks}
        {daySquares}
      </div>
    </div>
  );
}
