import { useState } from 'react';
import PropTypes from 'prop-types';
import BigCalendar from 'react-big-calendar';
import withDragAndDrop from 'react-big-calendar/lib/addons/dragAndDrop';
import 'react-big-calendar/lib/addons/dragAndDrop/styles.css';
import moment from 'moment';
import './ShiftCalendar.css';
import Toolbar from './Toolbar';
import Event from './Event';
import { shiftTileStyle } from '../shifts/tileStyle';
import { useStore } from '../../store/react.jsx';
import { users } from '../../store/app.js';

const localizer = BigCalendar.momentLocalizer(moment);
const DragAndDropCalendar = withDragAndDrop(BigCalendar);
const ALL_VIEWS = Object.values(BigCalendar.Views);

// Labels react-big-calendar renders itself (agenda headers, overflow link)
const MESSAGES = {
  date: 'Datum',
  time: 'Čas',
  event: 'Směna',
  allDay: 'Celý den',
  noEventsInRange: ' ',
  showMore: (total) => `+${total} další`,
};

const ShiftAgenda = ({ event }) => (
  <span>
    <strong>{event.title}</strong>
    {event.note !== '' && (
      <p style={{ borderTop: '1px solid currentColor', opacity: 0.85 }}>
        {event.note}
      </p>
    )}
  </span>
);

ShiftAgenda.propTypes = {
  event: PropTypes.shape({
    title: PropTypes.string,
    note: PropTypes.string,
  }).isRequired,
};

const COMPONENTS = {
  event: Event,
  toolbar: Toolbar,
  agenda: { event: ShiftAgenda },
};

// Phones get the day view; a 7-column week is unreadable at 375px
export const initialView = () => (window.innerWidth < 600 ? 'day' : 'week');

/*
 * Managers edit on the calendar (select a slot, drag, resize) and also get
 * the work-week view; employees keep react-big-calendar's default views.
 */
const ShiftCalendar = ({ role, shifts, ...calendarProps }) => {
  const [defaultView] = useState(initialView);
  const allUsers = useStore(users);
  const isManager = role === 'manager';
  const Calendar = isManager ? DragAndDropCalendar : BigCalendar;
  const managerProps = isManager && {
    selectable: true,
    resizable: true,
    longPressThreshold: 0,
    views: ALL_VIEWS,
  };

  return (
    <Calendar
      culture='cs'
      localizer={localizer}
      events={shifts}
      defaultView={defaultView}
      scrollToTime={new Date(1970, 1, 1, 6)}
      defaultDate={new Date()}
      style={{ height: '100vh' }}
      showMultiDayTimes
      eventPropGetter={(shift) => shiftTileStyle(shift, role, allUsers)}
      messages={MESSAGES}
      components={COMPONENTS}
      {...managerProps}
      {...calendarProps}
    />
  );
};

ShiftCalendar.propTypes = {
  role: PropTypes.oneOf(['manager', 'employee']).isRequired,
  shifts: PropTypes.array.isRequired,
};

export default ShiftCalendar;
