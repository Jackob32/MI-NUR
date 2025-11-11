import React, { useState } from 'react';
import PropTypes from 'prop-types';
import Typography from '@material-ui/core/Typography';
import ShiftDetailDialog from '../shifts/ShiftDetailDialog';
import { useNotify } from '../notify/Notify';
import { useStore } from '../../store/react.jsx';
import { shifts, users } from '../../store/app.js';
import { managerSettings } from '../../store/settings.js';
import { levelById } from '../../domain/interest';
import ShiftCalendar from './ShiftCalendar';
import EmptyState from './EmptyState';
import { useKeyDown } from './useKeyDown';

const EmployeeCalendar = ({ filter, currentUserEmail }) => {
  const allShifts = useStore(shifts);
  const settings = useStore(managerSettings);
  const notify = useNotify();
  const [detailShift, setDetailShift] = useState(null);

  const { interestMode } = settings;
  const showCapacity = settings.employeeShowCapacity !== false;
  const showAssignees = settings.employeeShowAssignees !== false;
  const onlyAvailable = settings.employeeShowOnlyAvailable === true;

  const closeDetail = () => setDetailShift(null);

  useKeyDown((e) => {
    if (e.key === 'Escape' && detailShift) closeDetail();
  });

  const isMine = (shift) =>
    shift.employees.some((emp) => emp.email === currentUserEmail);

  const toggleSignUp = (shift) => {
    if (shift.locked) {
      notify.error('Tato směna je uzamčena.');
      return;
    }
    const stored = allShifts.find((s) => s.id === shift.id);
    if (isMine(stored)) {
      shifts.update({
        ...stored,
        employees: stored.employees.filter(
          (emp) => emp.email !== currentUserEmail,
        ),
      });
      notify.success('Odhlásili jste se ze směny');
    } else if (stored.employees.length < stored.capacity) {
      const me = users.get().find((u) => u.email === currentUserEmail);
      if (!me) return;
      shifts.update({ ...stored, employees: [...stored.employees, me] });
      notify.success('Přihlásili jste se na směnu');
    } else {
      notify.error('Směna je plně obsazena.');
    }
  };

  // level null withdraws my interest
  const expressInterest = (level) => {
    if (!detailShift) return;
    const stored = allShifts.find((s) => s.id === detailShift.id);
    if (!stored) return;
    const me = users.known().find((u) => u.email === currentUserEmail);
    if (!me) return;

    const interests = stored.interests || [];
    const mine = interests.find((i) => i.email === currentUserEmail);
    let next;
    if (level === null) {
      next = interests.filter((i) => i.email !== currentUserEmail);
    } else if (mine) {
      next = interests.map((i) => (i === mine ? { ...i, level } : i));
    } else {
      const { firstname, lastname } = me;
      next = [
        ...interests,
        { email: currentUserEmail, firstname, lastname, level },
      ];
    }

    shifts.update({ ...stored, interests: next });
    closeDetail();
    notify.success(
      level
        ? `Uloženo: ${levelById(level)?.label || level}`
        : 'Zájem byl odebrán',
    );
  };

  const selectShift = (shift) => {
    if (interestMode) setDetailShift(shift);
    else toggleSignUp(shift);
  };

  // The three groups are disjoint, so no shift is listed twice.
  const isFull = (s) => s.employees.length >= s.capacity;
  const now = new Date();
  const visible = [
    ...(filter.mine ? allShifts.filter(isMine) : []),
    ...(filter.open ? allShifts.filter((s) => !isMine(s) && !isFull(s)) : []),
    ...(filter.booked ? allShifts.filter((s) => !isMine(s) && isFull(s)) : []),
  ].filter(
    (s) =>
      (filter.past || new Date(s.end) >= now) && !(onlyAvailable && isFull(s)),
  );

  // Event.jsx and shiftTileStyle read these display-only fields
  const tiles = visible.map((s) => {
    const mine = isMine(s);
    const myInterest =
      interestMode &&
      !mine &&
      (s.interests || []).find((i) => i.email === currentUserEmail);
    return {
      ...s,
      _showCapacity: showCapacity,
      _mine: mine,
      _myLevel: myInterest ? myInterest.level : null,
    };
  });

  return (
    <div className='App'>
      <Typography
        variant='body2'
        color='textSecondary'
        style={{ marginBottom: 8 }}
      >
        {interestMode
          ? 'Klikněte na směnu pro vyjádření zájmu.'
          : 'Klikněte na směnu pro přihlášení nebo odhlášení.'}
      </Typography>

      {tiles.length === 0 && (
        <EmptyState>Žádné směny k zobrazení pro zvolené filtry.</EmptyState>
      )}

      <ShiftCalendar
        viewer='employee'
        shifts={tiles}
        onSelectEvent={selectShift}
      />

      <ShiftDetailDialog
        shift={detailShift}
        currentUserEmail={currentUserEmail}
        showCapacity={showCapacity}
        showAssignees={showAssignees}
        onInterest={expressInterest}
        onClose={closeDetail}
      />
    </div>
  );
};

EmployeeCalendar.propTypes = {
  filter: PropTypes.shape({
    mine: PropTypes.bool.isRequired,
    open: PropTypes.bool.isRequired,
    booked: PropTypes.bool.isRequired,
    past: PropTypes.bool.isRequired,
  }).isRequired,
  currentUserEmail: PropTypes.string.isRequired,
};

export default EmployeeCalendar;
