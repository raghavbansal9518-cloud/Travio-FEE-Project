import { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';

const TravelCalendar = () => {
  const { language, locale, t } = useLanguage();
  // --- State ---
  // currentDate controls which month is being viewed
  const [currentDate, setCurrentDate] = useState(new Date());
  
  // selectedDay tracks which day the user has clicked on
  const [selectedDay, setSelectedDay] = useState(new Date().getDate());

  // Weekday labels formatted according to active language
  const getWeekdayLabels = (loc) => {
    try {
      const baseDate = new Date(2023, 0, 1); // Sunday, Jan 1, 2023
      const labels = [];
      const formatter = new Intl.DateTimeFormat(loc, { weekday: 'short' });
      for (let i = 0; i < 7; i++) {
        const d = new Date(baseDate);
        d.setDate(baseDate.getDate() + i);
        labels.push(formatter.format(d));
      }
      return labels;
    } catch {
      return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    }
  };

  const daysOfWeek = getWeekdayLabels(locale);
  
  // Hardcoded events for demonstration purposes
  const events = {
    10: { icon: 'flight_takeoff', name: t('Trip to Bali') },
    12: { icon: 'hotel', name: t('Check-in') },
    24: { icon: 'flight_land', name: t('Return Flight') }
  };

  // --- Handlers ---
  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    setSelectedDay(null);
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    setSelectedDay(null);
  };

  // --- Calendar Math Helpers ---
  const getDaysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year, month) => new Date(year, month, 1).getDay();

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);

  const monthName = currentDate.toLocaleString(locale || language || 'en', { month: 'short' });

  // --- Render Function ---
  const renderCells = () => {
    const cells = [];
    const prevMonthDays = new Date(year, month, 0).getDate();

    for (let i = firstDay - 1; i >= 0; i--) {
      cells.push(
        <div key={`prev-${i}`} className="calendar-day outside">
          <span className="day-number">{prevMonthDays - i}</span>
        </div>
      );
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const isSelected = day === selectedDay;
      const event = events[day];

      cells.push(
        <div
          key={day}
          role="button"
          tabIndex={0}
          className={`calendar-day ${isSelected ? 'selected' : ''} ${event ? 'has-event' : ''}`}
          onClick={() => setSelectedDay(day)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setSelectedDay(day);
            }
          }}
          title={event ? event.name : undefined}
        >
          <span className="day-number">{day}</span>
          {event && <span className="calendar-event-dot" aria-label={event.name} />}
        </div>
      );
    }

    const totalCells = firstDay + daysInMonth;
    const trailing = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
    for (let i = 1; i <= trailing; i++) {
      cells.push(
        <div key={`next-${i}`} className="calendar-day outside">
          <span className="day-number">{i}</span>
        </div>
      );
    }

    return cells;
  };

  return (
    <section className="travel-calendar-card">
      <header className="calendar-header">
        <div className="calendar-title-group">
          <span className="material-symbols-rounded widget-title-icon">calendar_month</span>
          <h3>{t('Your Calendar')}</h3>
        </div>
        <div className="calendar-month-controls">
          <button type="button" onClick={handlePrevMonth} aria-label={t('Previous Month')}>
            <span className="material-symbols-rounded">chevron_left</span>
          </button>
          <span className="calendar-month-label">{monthName} {year}</span>
          <button type="button" onClick={handleNextMonth} aria-label={t('Next Month')}>
            <span className="material-symbols-rounded">chevron_right</span>
          </button>
        </div>
      </header>

      <div className="calendar-grid">
        {daysOfWeek.map((day, idx) => (
          <div key={`${day}-${idx}`} className="calendar-weekday">{day}</div>
        ))}
        {renderCells()}
      </div>
    </section>
  );
};

export default TravelCalendar;
