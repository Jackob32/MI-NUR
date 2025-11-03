import React, { Component } from 'react';
import BigCalendar from 'react-big-calendar';
import moment from 'moment';
import './Cal.css';
import PropTypes from 'prop-types';
import Button from '@material-ui/core/Button';
import { users as seedUsers } from '../../seed.js';
import { shifts, users } from '../../store/app.js';
import { withStore } from '../../store/react.jsx';
import StatCard from '../common/StatCard';
import { COLORS, STATUS, mix } from '../../constants/colors';
import Toolbar from './Toolbar';
import Event from './Event';
import ConfirmDialog from '../shifts/ConfirmDialog';
import CreateShiftDialog from '../shifts/CreateShiftDialog';
import ShiftDetailDialog from '../shifts/ShiftDetailDialog';
import ShiftEditorDialog from '../shifts/ShiftEditorDialog';
import { withNotify } from '../notify/Notify';
import 'react-big-calendar/lib/addons/dragAndDrop/styles.css';
import withDragAndDrop from 'react-big-calendar/lib/addons/dragAndDrop';
import { exportShiftsToCSV } from '../../functions';
import { fillState, shiftByWeeks } from '../../domain/shift';
import { levelById } from '../../domain/interest';
import { autoAssign } from '../../domain/assign';
import Lock from '@material-ui/icons/Lock';
import LockOpen from '@material-ui/icons/LockOpen';
import Typography from '@material-ui/core/Typography/Typography';
import GetApp from '@material-ui/icons/GetApp';
import FileCopy from '@material-ui/icons/FileCopy';

// stored users win; seed rows still resolve people missing from them
const assignableUsers = () => [...users.get(), ...seedUsers];

/* ─── Czech plurals: 1 směna, 2–4 směny, 0 / 5+ směn ───────────────────────── */
const shiftsWord = (n) =>
  n === 1 ? 'směna' : n >= 2 && n <= 4 ? 'směny' : 'směn';
const understaffedPhrase = (n) =>
  n === 1
    ? 'směna je obsazena'
    : n >= 2 && n <= 4
      ? 'směny jsou obsazeny'
      : 'směn je obsazeno';

/* ─── Calendar setup ────────────────────────────────────────────────────────── */
// Labels react-big-calendar renders itself (agenda headers, overflow link)
const CAL_MESSAGES = {
  date: 'Datum',
  time: 'Čas',
  event: 'Směna',
  allDay: 'Celý den',
  noEventsInRange: ' ',
  showMore: (total) => `+${total} další`,
};

const localizer = BigCalendar.momentLocalizer(moment);
const DragAndDropCalendar = withDragAndDrop(BigCalendar);

/* ─── Colours / labels imported from src/constants/calendar.js ──────────────── */

class Cal extends Component {
  /* ── Lifecycle ──────────────────────────────────────────────────────────── */
  componentDidMount() {
    document.addEventListener('keydown', this.handleKeyDown);
  }
  componentWillUnmount() {
    document.removeEventListener('keydown', this.handleKeyDown);
  }

  /* ── Keyboard shortcuts ─────────────────────────────────────────────────── */
  handleKeyDown = (e) => {
    const tag = e.target && e.target.tagName;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;

    if (e.key === 'Escape') {
      if (this.state.isLockWarningOpen) {
        this.setState({ isLockWarningOpen: false });
        return;
      }
      if (this.state.detailShift) {
        this.closeDetail();
        return;
      }
      if (this.state.isConfirmDeleteOpen) {
        this.setState({ isConfirmDeleteOpen: false });
        return;
      }
      if (this.state.editingShift) {
        this.handleClose();
        return;
      }
      if (this.state.pendingSlot) {
        this.handleCreateClose();
        return;
      }
    }
    if (
      e.key === 'n' &&
      this.props.auth === 'manager' &&
      !this.state.editingShift &&
      !this.state.pendingSlot
    ) {
      e.preventDefault();
      const now = new Date();
      const start = new Date(now);
      start.setMinutes(0, 0, 0);
      const end = new Date(start);
      end.setHours(end.getHours() + 1);
      this.setState({ pendingSlot: { start, end } });
    }
  };

  /* ── Slot selection (create) ────────────────────────────────────────────── */
  handleSelect = ({ start, end }) => {
    if (this.props.auth === 'manager') {
      this.setState({ pendingSlot: { start, end } });
    }
  };

  handleCreateClose = () => this.setState({ pendingSlot: null });

  handleCreate = (draft, repeatWeeks) => {
    const toAdd = [draft];
    for (let w = 1; w < repeatWeeks; w++) {
      toAdd.push(shiftByWeeks(draft, w));
    }
    shifts.add(toAdd);
    this.setState({ firstevent: false, pendingSlot: null });
    this.props.notify.success(
      repeatWeeks > 1
        ? `Vytvořeno ${repeatWeeks} opakujících se směn`
        : 'Byla vložena nová směna',
    );
  };

  /* ── Edit dialog ────────────────────────────────────────────────────────── */
  handleClickOpen = (e) => {
    const index = this.props.shifts.findIndex((x) => x.id === e.id);
    if (this.props.auth === 'manager') {
      this.setState({ editingShift: { ...this.props.shifts[index] } });
    }
  };

  handleClose = () => this.setState({ editingShift: null });

  // Duplicates the stored shift, so unsaved editor changes are not copied.
  handleDuplicate = (draft) => {
    const index = this.props.shifts.findIndex((x) => x.id === draft.id);
    const duplicate = {
      ...this.props.shifts[index],
      employees: [],
      interests: [],
    };
    shifts.add([duplicate]);
    this.setState({ firstevent: false });
    this.handleClose();
    this.props.notify.success(`Směna ${duplicate.title} byla zduplikována`);
  };

  /* ── Copy shift to next week (#17) ──────────────────────────────────────── */
  handleCopyNextWeek = (draft) => {
    const copied = {
      ...shiftByWeeks(draft, 1),
      employees: [],
      interests: [],
      locked: false,
    };
    shifts.add([copied]);
    this.handleClose();
    this.props.notify.success('Směna zkopírována na příští týden');
  };

  /* ── Bulk copy current week ──────────────────────────────────────────────── */
  handleBulkCopyWeek = () => {
    // Always the week containing the current date: copying a whole month one
    // week forward would stack overlapping duplicates.
    const start = moment(this.state.currentDate).startOf('isoWeek').toDate();
    const end = moment(this.state.currentDate).endOf('isoWeek').toDate();

    const toCopy = this.props.shifts.filter(
      (e) => new Date(e.start) >= start && new Date(e.start) <= end,
    );
    if (toCopy.length === 0) {
      this.props.notify.error(
        'V tomto týdnu nejsou žádné směny ke zkopírování.',
      );
      return;
    }

    const copies = toCopy.map((ev) => ({
      ...shiftByWeeks(ev, 1),
      employees: [],
      interests: [],
      locked: false,
    }));

    shifts.add(copies);
    this.props.notify.success(
      `Na příští týden zkopírováno: ${copies.length} ${shiftsWord(copies.length)}`,
    );
  };

  handleSave = (shift) => {
    shifts.update(shift);
    this.handleClose();
  };

  /* ── Confirm delete (#10) ───────────────────────────────────────────────── */
  handleDelete = (draft) =>
    this.setState({ isConfirmDeleteOpen: true, deleteTarget: draft });

  confirmDelete = () => {
    const removed = this.props.shifts.find(
      (x) => x.id === this.state.deleteTarget.id,
    );
    if (!removed) return;
    const { restore } = shifts.remove(removed.id);
    this.setState({ isConfirmDeleteOpen: false });
    this.handleClose();
    this.props.notify.undo(`Směna „${removed.title}“ byla smazána`, restore);
  };

  /* ── Employee: click shift ──────────────────────────────────────────────── */
  handleEmployeeShiftClick = (event) => {
    if (this.props.interestMode) {
      this.setState({ detailShift: event });
    } else {
      this.addUserToEvent(event);
    }
  };

  /* ── Employee: express interest ─────────────────────────────────────────── */
  handleExpressInterest = (level) => {
    const e = this.state.detailShift;
    if (!e) return;
    const currentEvent = this.props.shifts.find((x) => x.id === e.id);
    if (!currentEvent) return;
    const myEmail = this.props.searchEmployee;
    const myUser =
      users.get().find((u) => u.email === myEmail) ||
      seedUsers.find((u) => u.email === myEmail);
    if (!myUser) return;

    const existingIdx = (currentEvent.interests || []).findIndex(
      (i) => i.email === myEmail,
    );
    let newInterests;
    if (level === null) {
      newInterests = (currentEvent.interests || []).filter(
        (i) => i.email !== myEmail,
      );
    } else if (existingIdx >= 0) {
      newInterests = [...(currentEvent.interests || [])];
      newInterests[existingIdx] = { ...newInterests[existingIdx], level };
    } else {
      newInterests = [
        ...(currentEvent.interests || []),
        {
          email: myEmail,
          firstname: myUser.firstname,
          lastname: myUser.lastname,
          level,
        },
      ];
    }

    shifts.update({ ...currentEvent, interests: newInterests });
    this.closeDetail();
    this.props.notify.success(
      level ? `Uloženo: ${levelById(level)?.label || level}` : 'Zájem byl odebrán',
    );
  };

  closeDetail = () => this.setState({ detailShift: null });

  /* ── Employee: enroll / unenroll (#16 capacity enforcement) ────────────── */
  addUserToEvent = (e) => {
    if (e.locked) {
      this.props.notify.error('Tato směna je uzamčena.');
      return;
    }
    const currentEvent = this.props.shifts.find((x) => x.id === e.id);
    const isEnrolled = currentEvent.employees.some(
      (emp) => emp.email === this.props.searchEmployee,
    );

    if (isEnrolled) {
      const updatedEmployees = currentEvent.employees.filter(
        (emp) => emp.email !== this.props.searchEmployee,
      );
      shifts.update({ ...currentEvent, employees: updatedEmployees });
      this.setState({ firstevent: false });
      this.props.notify.success('Odhlásili jste se ze směny');
    } else if (currentEvent.employees.length < currentEvent.capacity) {
      const user = users
        .get()
        .find((x) => x.email === this.props.searchEmployee);
      if (!user) return;
      shifts.update({
        ...currentEvent,
        employees: [...currentEvent.employees, user],
      });
      this.setState({ firstevent: false });
      this.props.notify.success('Přihlásili jste se na směnu');
    } else {
      this.props.notify.error('Směna je plně obsazena.');
    }
  };

  /* ── Auto-assign single shift ────────────────────────────────────────────── */
  // Returns the new staff for the editor's draft, or null when nothing ran.
  handleAutoAssignShift = (mode, draft) => {
    const evIdx = this.props.shifts.findIndex((x) => x.id === draft.id);
    if (evIdx < 0) return null;
    if (draft.locked) {
      this.props.notify.error('Směna je uzamčena.');
      return null;
    }

    // the editor draft, with its unsaved staff, stands in for the stored shift
    const run = autoAssign(
      this.props.shifts.map((e) => (e.id === draft.id ? draft : e)),
      assignableUsers(),
      { strategy: mode, only: new Set([draft.id]) },
    );
    const { employees } = run.shifts[evIdx];
    shifts.update({ ...this.props.shifts[evIdx], employees });
    this.props.notify.success(`Nová přiřazení: ${run.assigned}`);
    return employees;
  };

  /* ── Auto-assign all shifts ──────────────────────────────────────────────── */
  applyAutoAssignToAll = (strategy) => {
    const run = autoAssign(this.props.shifts, assignableUsers(), { strategy });
    if (run.considered === 0) {
      this.props.notify.error('Žádné směny se zájmy k přiřazení.');
      return null;
    }
    shifts.replace(run.shifts);
    return run;
  };

  handleAutoAssignAll = (mode) => {
    const run = this.applyAutoAssignToAll(mode);
    if (!run) return;
    this.props.notify.success(
      `Auto-přiřazení hotovo – nová přiřazení: ${run.assigned} (posouzené směny: ${run.considered})`,
    );
  };

  handleAutoAssignMRV = () => {
    const run = this.applyAutoAssignToAll('mrv');
    if (!run) return;
    this.props.notify.success(
      `MRV hotovo – nová přiřazení: ${run.assigned} (posouzené směny: ${run.considered})`,
    );
  };

  /* ── Lock / unlock everything in the visible range (#19) ────────────────── */
  visibleRange = () => {
    const { currentDate, currentView } = this.state;
    const unit = { day: 'day', week: 'isoWeek', month: 'month' }[currentView];
    if (unit) {
      return {
        start: moment(currentDate).startOf(unit).toDate(),
        end: moment(currentDate).endOf(unit).toDate(),
      };
    }
    // Agenda lists 30 days from the current date
    return {
      start: moment(currentDate).startOf('day').toDate(),
      end: moment(currentDate).add(30, 'days').endOf('day').toDate(),
    };
  };

  isInRange = (ev, range) =>
    new Date(ev.start) >= range.start && new Date(ev.start) <= range.end;

  manageLock = (lock) => {
    const range = this.visibleRange();
    const count = this.props.shifts.filter((ev) =>
      this.isInRange(ev, range),
    ).length;
    shifts.replace(
      this.props.shifts.map((ev) =>
        this.isInRange(ev, range) ? { ...ev, locked: lock } : ev,
      ),
    );
    return count;
  };

  handleLock = () => {
    const range = this.visibleRange();
    const understaffed = this.props.shifts.filter(
      (ev) =>
        this.isInRange(ev, range) &&
        ev.capacity > 0 &&
        ev.employees.length < ev.capacity * 0.5,
    ).length;

    if (understaffed > 0) {
      this.setState({
        isLockWarningOpen: true,
        lockWarningUnderstaffed: understaffed,
      });
    } else {
      const count = this.manageLock(true);
      this.props.notify.success(`Uzamčeno: ${count} ${shiftsWord(count)}`);
    }
  };

  confirmLock = () => {
    const count = this.manageLock(true);
    this.setState({ isLockWarningOpen: false });
    this.props.notify.success(`Uzamčeno: ${count} ${shiftsWord(count)}`);
  };

  handleOpen = () => {
    const count = this.manageLock(false);
    this.props.notify.success(`Odemčeno: ${count} ${shiftsWord(count)}`);
  };

  /* ── Drag/resize ────────────────────────────────────────────────────────── */
  resizeEvent = ({ event, start, end }) => {
    shifts.move(event.id, { start, end });
  };

  moveEvent = ({ event, start, end, isAllDay: droppedOnAllDaySlot }) => {
    const allDay =
      event.allDay && !droppedOnAllDaySlot
        ? false
        : !event.allDay && droppedOnAllDaySlot
          ? true
          : event.allDay;
    // `event` is the calendar's display copy: update the stored shift by id
    shifts.move(event.id, { start, end, allDay });
  };

  /* ── Event colour (#7 custom colors) ───────────────────────────────────── */
  eventStyleGetter = (event) => {
    const filled = event.employees.length;
    const solid = (backgroundColor) => ({
      // no `border` shorthand: it would clash with borderLeft when a tile turns light
      style: { backgroundColor, color: 'white', borderRadius: '6px' },
    });

    if (this.props.auth === 'manager') {
      if (event.color) return solid(event.color);
      return solid(STATUS[fillState(event)]);
    }

    // Employee view. Solid tiles are facts (assigned / open / full); a light
    // tile with a coloured edge is only my expressed interest, so "Chci" can
    // never be mistaken for being on the shift. Manager colours don't apply.
    if (event._mine) return solid(STATUS.mine);
    if (event._myLevel) {
      const c = levelById(event._myLevel)?.color || COLORS.slate;
      return {
        className: 'shift-tentative',
        style: {
          backgroundColor: mix(c, '#FFFFFF', 0.85),
          color: mix(c, COLORS.ink1, 0.35),
          borderRadius: '6px',
          borderLeft: `4px solid ${c}`,
        },
      };
    }
    return solid(filled >= event.capacity ? STATUS.booked : STATUS.open);
  };

  /* ── Constructor ────────────────────────────────────────────────────────── */
  constructor(props) {
    super(props);
    this.state = {
      firstevent: true,
      editingShift: null,
      deleteTarget: null,
      currentDate: new Date(),
      // Phones get the day view; a 7-column week is unreadable at 375px
      currentView: window.innerWidth < 600 ? 'day' : 'week',
      pendingSlot: null,
      isConfirmDeleteOpen: false,
      detailShift: null,
      isLockWarningOpen: false,
      lockWarningUnderstaffed: 0,
    };
    if (this.props.bell === true) this.bell = true;
  }

  EventAgenda({ event }) {
    return (
      <span>
        <strong>{event.title}</strong>
        {event.note !== '' && (
          <p style={{ borderTop: '1px solid currentColor', opacity: 0.85 }}>
            {event.note}
          </p>
        )}
      </span>
    );
  }

  render() {
    /* ── Visibility flags for employee view ───────────────────────────── */
    const isEmployee = this.props.auth !== 'manager';
    const showCapacity =
      !isEmployee || this.props.employeeShowCapacity !== false;
    const showAssignees =
      !isEmployee || this.props.employeeShowAssignees !== false;

    /* ── Filter visible events ─────────────────────────────────────────── */
    const now = new Date();
    let showEvents = [];
    if (this.props.auth === 'manager') {
      // over capacity is still a reached capacity, so it shows under "full"
      const shownStates = [
        this.props.freeshifts && 'empty',
        this.props.partialshifts && 'partial',
        this.props.fullshifts && 'full',
        this.props.fullshifts && 'over',
      ];
      showEvents = this.props.shifts.filter((e) =>
        shownStates.includes(fillState(e)),
      );
      if (this.props.searchEmployee !== '') {
        showEvents = showEvents.filter((e) =>
          e.employees.some(
            (emp) =>
              emp.firstname.includes(this.props.searchEmployee) ||
              emp.lastname.includes(this.props.searchEmployee) ||
              (emp.firstname + ' ' + emp.lastname).includes(
                this.props.searchEmployee,
              ) ||
              emp.email.includes(this.props.searchEmployee),
          ),
        );
      }
    }
    if (this.props.auth === 'employee') {
      const myEmail = this.props.searchEmployee;
      const collected = [];
      if (this.props.partialshifts)
        collected.push(
          ...this.props.shifts.filter((e) =>
            e.employees.some((emp) => emp.email === myEmail),
          ),
        );
      if (this.props.freeshifts)
        collected.push(
          ...this.props.shifts.filter(
            (e) =>
              e.employees.length < e.capacity &&
              !e.employees.some((emp) => emp.email === myEmail),
          ),
        );
      if (this.props.fullshifts)
        collected.push(
          ...this.props.shifts.filter(
            (e) =>
              e.employees.length >= e.capacity &&
              !e.employees.some((emp) => emp.email === myEmail),
          ),
        );
      const seen = new Set();
      showEvents = collected.filter((e) => {
        if (seen.has(e.id)) return false;
        seen.add(e.id);
        return true;
      });
      if (!this.props.showPastShifts) {
        showEvents = showEvents.filter((e) => new Date(e.end) >= now);
      }
      if (this.props.employeeShowOnlyAvailable) {
        showEvents = showEvents.filter((e) => e.employees.length < e.capacity);
      }
    }

    /* Inject display-settings into each event so Event.jsx can read them */
    const me = this.props.searchEmployee;
    const displayEvents = showEvents.map((e) => {
      const mine = isEmployee && e.employees.some((x) => x.email === me);
      const myInterest =
        isEmployee &&
        this.props.interestMode &&
        !mine &&
        (e.interests || []).find((i) => i.email === me);
      return {
        ...e,
        _showCapacity: showCapacity,
        _mine: mine,
        _myLevel: myInterest ? myInterest.level : null,
      };
    });

    const allViews = Object.keys(BigCalendar.Views).map(
      (k) => BigCalendar.Views[k],
    );

    /* ── Stats (#8) ────────────────────────────────────────────────────── */
    const total = this.props.shifts.length;
    const states = this.props.shifts.map(fillState);
    const emptyCount = states.filter((s) => s === 'empty').length;
    const partCount = states.filter((s) => s === 'partial').length;
    const fullCount = states.filter((s) => s === 'full' || s === 'over').length;
    const totalSlots = this.props.shifts.reduce((s, e) => s + e.capacity, 0);
    const filledSlots = this.props.shifts.reduce(
      (s, e) => s + Math.min(e.employees.length, e.capacity),
      0,
    );
    const fillRate =
      totalSlots > 0 ? Math.round((filledSlots / totalSlots) * 100) : 0;

    return (
      <div className='App'>
        {/* ── Manager hint & stats ──────────────────────────────────── */}
        {this.state.firstevent && this.props.auth === 'manager' && (
          <Typography
            variant='body2'
            color='textSecondary'
            style={{ marginBottom: 8 }}
          >
            Klikněte do kalendáře pro vytvoření nové směny · <kbd>N</kbd> = nová
            směna dnes
          </Typography>
        )}
        {this.state.firstevent && this.props.auth === 'employee' && (
          <Typography
            variant='body2'
            color='textSecondary'
            style={{ marginBottom: 8 }}
          >
            {this.props.interestMode
              ? 'Klikněte na směnu pro vyjádření zájmu.'
              : 'Klikněte na směnu pro přihlášení nebo odhlášení.'}
          </Typography>
        )}

        {this.props.auth === 'manager' && (
          <div
            style={{
              display: 'flex',
              gap: 8,
              marginBottom: 10,
              flexWrap: 'wrap',
              alignItems: 'center',
            }}
          >
            {/* Stats bar */}
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <StatCard label='Celkem' value={total} color={COLORS.ink2} minWidth={80} />
              <StatCard label='Neobsazené' value={emptyCount} color={STATUS.empty} minWidth={80} />
              <StatCard label='Částečně' value={partCount} color={STATUS.partial} minWidth={80} />
              <StatCard label='Plně' value={fullCount} color={STATUS.full} minWidth={80} />
              <StatCard label='Obsazenost' value={`${fillRate}%`} color={COLORS.blue} minWidth={80} />
            </div>

            {/* Action buttons */}
            <div
              style={{
                display: 'flex',
                gap: 6,
                marginLeft: 'auto',
                flexWrap: 'wrap',
              }}
            >
              {this.props.interestMode && (
                <>
                  <Button
                    variant='contained'
                    onClick={this.handleAutoAssignMRV}
                    size='small'
                    style={{
                      background: '#7C3AED',
                      color: '#fff',
                      boxShadow: 'none',
                    }}
                  >
                    Auto-přiřadit (MRV)
                  </Button>
                  <Button
                    variant='outlined'
                    onClick={() => this.handleAutoAssignAll('greedy')}
                    size='small'
                    style={{ borderColor: '#059669', color: '#059669' }}
                  >
                    Auto (Greedy)
                  </Button>
                  <Button
                    variant='outlined'
                    onClick={() => this.handleAutoAssignAll('balanced')}
                    size='small'
                    style={{ borderColor: '#1A73E8', color: '#1A73E8' }}
                  >
                    Auto (Rovnoměrně)
                  </Button>
                </>
              )}
              <Button
                variant='outlined'
                onClick={this.handleBulkCopyWeek}
                size='small'
              >
                <FileCopy style={{ fontSize: 15, marginRight: 4 }} />
                Kopírovat týden
              </Button>
              <Button variant='outlined' onClick={this.handleLock} size='small'>
                <Lock style={{ fontSize: 16, marginRight: 5 }} />
                Uzamknout
              </Button>
              <Button variant='outlined' onClick={this.handleOpen} size='small'>
                <LockOpen style={{ fontSize: 16, marginRight: 5 }} />
                Odemknout
              </Button>
              <Button
                variant='outlined'
                onClick={() => exportShiftsToCSV(this.props.shifts)}
                size='small'
              >
                <GetApp style={{ fontSize: 16, marginRight: 5 }} />
                Export CSV
              </Button>
            </div>
          </div>
        )}

        {/* ── Empty state (#9) ─────────────────────────────────────── */}
        {displayEvents.length === 0 && (
          <div
            style={{
              textAlign: 'center',
              padding: '10px 16px',
              marginBottom: 8,
              background: '#F8FAFC',
              border: '1px dashed #CBD5E1',
              borderRadius: 10,
            }}
          >
            <Typography variant='body2' color='textSecondary'>
              {this.props.auth === 'manager'
                ? 'Žádné směny k zobrazení. Klikněte do kalendáře pro vytvoření nové směny.'
                : 'Žádné směny k zobrazení pro zvolené filtry.'}
            </Typography>
          </div>
        )}

        {/* ── Calendar ─────────────────────────────────────────────── */}
        {this.props.auth === 'manager' ? (
          <DragAndDropCalendar
            culture='cs'
            selectable
            resizable
            localizer={localizer}
            events={displayEvents}
            defaultView={this.state.currentView}
            scrollToTime={new Date(1970, 1, 1, 6)}
            defaultDate={new Date()}
            onSelectEvent={(event) => this.handleClickOpen(event)}
            onSelectSlot={this.handleSelect}
            style={{ height: '100vh' }}
            onEventDrop={this.moveEvent}
            onEventResize={this.resizeEvent}
            onNavigate={(date) => this.setState({ currentDate: date })}
            onView={(view) => this.setState({ currentView: view })}
            longPressThreshold={0}
            showMultiDayTimes
            views={allViews}
            eventPropGetter={this.eventStyleGetter}
            messages={CAL_MESSAGES}
            components={{
              event: Event,
              toolbar: Toolbar,
              agenda: { event: this.EventAgenda },
            }}
          />
        ) : (
          <BigCalendar
            culture='cs'
            localizer={localizer}
            events={displayEvents}
            defaultView={this.state.currentView}
            scrollToTime={new Date(1970, 1, 1, 6)}
            defaultDate={new Date()}
            style={{ height: '100vh' }}
            eventPropGetter={this.eventStyleGetter}
            onSelectEvent={this.handleEmployeeShiftClick}
            showMultiDayTimes
            messages={CAL_MESSAGES}
            components={{
              event: Event,
              toolbar: Toolbar,
              agenda: { event: this.EventAgenda },
            }}
          />
        )}

        <ShiftEditorDialog
          shift={this.state.editingShift}
          interestMode={this.props.interestMode}
          onSave={this.handleSave}
          onDelete={this.handleDelete}
          onDuplicate={this.handleDuplicate}
          onCopyNextWeek={this.handleCopyNextWeek}
          onAutoAssign={this.handleAutoAssignShift}
          onClose={this.handleClose}
        />

        <ConfirmDialog
          open={this.state.isConfirmDeleteOpen}
          title='Smazat směnu?'
          confirmLabel='Smazat'
          destructive
          onConfirm={this.confirmDelete}
          onCancel={() => this.setState({ isConfirmDeleteOpen: false })}
        >
          Opravdu chcete smazat směnu „{this.state.deleteTarget?.title}"?
          Tuto akci lze vrátit pomocí tlačítka „Vrátit zpět".
        </ConfirmDialog>

        <ConfirmDialog
          open={this.state.isLockWarningOpen}
          title='Varování: nedostatečné obsazení'
          confirmLabel='Uzamknout i tak'
          onConfirm={this.confirmLock}
          onCancel={() => this.setState({ isLockWarningOpen: false })}
        >
          <strong>{this.state.lockWarningUnderstaffed}</strong>{' '}
          {understaffedPhrase(this.state.lockWarningUnderstaffed)} méně než
          z 50 %. Přesto uzamknout?
        </ConfirmDialog>

        <CreateShiftDialog
          slot={this.state.pendingSlot}
          onCreate={this.handleCreate}
          onClose={this.handleCreateClose}
        />

        <ShiftDetailDialog
          shift={this.state.detailShift}
          currentUserEmail={this.props.searchEmployee}
          showCapacity={showCapacity}
          showAssignees={showAssignees}
          onInterest={this.handleExpressInterest}
          onClose={this.closeDetail}
        />
      </div>
    );
  }
}

Cal.propTypes = {
  interestMode: PropTypes.bool,
  showPastShifts: PropTypes.bool,
  employeeShowCapacity: PropTypes.bool,
  employeeShowAssignees: PropTypes.bool,
  employeeShowOnlyAvailable: PropTypes.bool,
  shifts: PropTypes.array.isRequired,
  notify: PropTypes.object.isRequired,
};

Cal.defaultProps = {
  interestMode: false,
  showPastShifts: false,
  employeeShowCapacity: true,
  employeeShowAssignees: true,
  employeeShowOnlyAvailable: false,
};

export default withNotify(withStore(shifts, 'shifts')(Cal));
