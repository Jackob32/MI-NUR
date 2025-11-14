import { useState } from 'react';
import PropTypes from 'prop-types';
import Typography from '@material-ui/core/Typography';
import ShiftDetailDialog from '../shifts/ShiftDetailDialog';
import { useNotify } from '../notify/Notify';
import { useStore } from '../../store/react.jsx';
import { shifts, users } from '../../store/app.js';
import { managerSettings } from '../../store/settings.js';
import { levelById } from '../../domain/interest';
import { staffOf } from '../../domain/shift';
import ShiftCalendar from './ShiftCalendar';
import EmptyState from './EmptyState';
import { useKeyDown } from './useKeyDown';

const EmployeeCalendar = ({ filter, currentUserId }) => {
  const allShifts = useStore(shifts);
  const allUsers = useStore(users);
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

  const isMine = (shift) => shift.staffIds.includes(currentUserId);
  const isFull = (shift) => staffOf(shift, allUsers).length >= shift.capacity;

  const toggleSignUp = (shift) => {
    if (shift.locked) {
      notify.error('Tato směna je uzamčena.');
      return;
    }
    const stored = allShifts.find((s) => s.id === shift.id);
    if (isMine(stored)) {
      shifts.update({
        ...stored,
        staffIds: stored.staffIds.filter((id) => id !== currentUserId),
      });
      notify.success('Odhlásili jste se ze směny');
    } else if (!isFull(stored)) {
      if (currentUserId === undefined) return;
      shifts.update({
        ...stored,
        staffIds: [...stored.staffIds, currentUserId],
      });
      notify.success('Přihlásili jste se na směnu');
    } else {
      notify.error('Směna je plně obsazena.');
    }
  };

  // level null withdraws my interest
  const expressInterest = (level) => {
    if (!detailShift) return;
    const stored = allShifts.find((s) => s.id === detailShift.id);
    if (!stored || currentUserId === undefined) return;

    const { interests } = stored;
    const mine = interests.find((i) => i.userId === currentUserId);
    let next;
    if (level === null) {
      next = interests.filter((i) => i.userId !== currentUserId);
    } else if (mine) {
      next = interests.map((i) => (i === mine ? { ...i, level } : i));
    } else {
      next = [...interests, { userId: currentUserId, level }];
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
      s.interests.find((i) => i.userId === currentUserId);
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
        currentUserId={currentUserId}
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
  // undefined when the signed-in email matches no stored user
  currentUserId: PropTypes.number,
};

export default EmployeeCalendar;
