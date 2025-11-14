import { useState } from 'react';
import PropTypes from 'prop-types';
import moment from 'moment';
import Button from '@material-ui/core/Button';
import { withStyles } from '@material-ui/core/styles';
import Lock from '@material-ui/icons/Lock';
import LockOpen from '@material-ui/icons/LockOpen';
import GetApp from '@material-ui/icons/GetApp';
import FileCopy from '@material-ui/icons/FileCopy';
import StatCard from '../common/StatCard';
import ConfirmDialog from '../shifts/ConfirmDialog';
import { useNotify } from '../notify/Notify';
import { useStore } from '../../store/react.jsx';
import { shifts, users } from '../../store/app.js';
import { managerSettings } from '../../store/settings.js';
import { exportShiftsToCSV } from '../../utils/csv';
import { fillState, shiftByWeeks, staffOf } from '../../domain/shift';
import { autoAssign } from '../../domain/assign';
import { plural } from '../../domain/czech';
import { COLORS, STATUS } from '../../constants/colors';
import { useKeyDown } from './useKeyDown';

const SHIFT_FORMS = { one: 'směna', few: 'směny', other: 'směn' };
const UNDERSTAFFED_FORMS = {
  one: 'směna je obsazena',
  few: 'směny jsou obsazeny',
  other: 'směn je obsazeno',
};

const styles = {
  root: {
    display: 'flex',
    gap: '8px',
    marginBottom: 10,
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  stats: { display: 'flex', gap: '6px', flexWrap: 'wrap' },
  actions: {
    display: 'flex',
    gap: '6px',
    marginLeft: 'auto',
    flexWrap: 'wrap',
  },
  copyIcon: { fontSize: 15, marginRight: 4 },
  actionIcon: { fontSize: 16, marginRight: 5 },
};

const visibleRange = (date, view) => {
  const unit = { day: 'day', week: 'isoWeek', month: 'month' }[view];
  if (unit) {
    return {
      start: moment(date).startOf(unit).toDate(),
      end: moment(date).endOf(unit).toDate(),
    };
  }
  // Agenda lists 30 days from the current date
  return {
    start: moment(date).startOf('day').toDate(),
    end: moment(date).add(30, 'days').endOf('day').toDate(),
  };
};

const isInRange = (shift, range) =>
  new Date(shift.start) >= range.start && new Date(shift.start) <= range.end;

const ManagerActions = ({ classes, date, view }) => {
  const allShifts = useStore(shifts);
  const allUsers = useStore(users);
  const { interestMode } = useStore(managerSettings);
  const notify = useNotify();
  const [understaffedToLock, setUnderstaffedToLock] = useState(0);
  const [isLockWarningOpen, setLockWarningOpen] = useState(false);

  useKeyDown((e) => {
    if (e.key === 'Escape' && isLockWarningOpen) setLockWarningOpen(false);
  });

  const autoAssignAll = (strategy, doneLabel) => {
    const run = autoAssign(allShifts, allUsers, { strategy });
    if (run.considered === 0) {
      notify.error('Žádné směny se zájmy k přiřazení.');
      return;
    }
    shifts.replace(run.shifts);
    notify.success(
      `${doneLabel} hotovo – nová přiřazení: ${run.assigned} (posouzené směny: ${run.considered})`,
    );
  };

  const copyWeek = () => {
    // Always the week containing the current date: copying a whole month one
    // week forward would stack overlapping duplicates.
    const start = moment(date).startOf('isoWeek').toDate();
    const end = moment(date).endOf('isoWeek').toDate();
    const toCopy = allShifts.filter(
      (s) => new Date(s.start) >= start && new Date(s.start) <= end,
    );
    if (toCopy.length === 0) {
      notify.error('V tomto týdnu nejsou žádné směny ke zkopírování.');
      return;
    }
    const copies = toCopy.map((s) => ({
      ...shiftByWeeks(s, 1),
      staffIds: [],
      interests: [],
      locked: false,
    }));
    shifts.add(copies);
    notify.success(
      `Na příští týden zkopírováno: ${copies.length} ${plural(copies.length, SHIFT_FORMS)}`,
    );
  };

  const setLockInRange = (locked) => {
    const range = visibleRange(date, view);
    const count = allShifts.filter((s) => isInRange(s, range)).length;
    shifts.replace(
      allShifts.map((s) => (isInRange(s, range) ? { ...s, locked } : s)),
    );
    return count;
  };

  const lockVisible = () => {
    const count = setLockInRange(true);
    notify.success(`Uzamčeno: ${count} ${plural(count, SHIFT_FORMS)}`);
  };

  const requestLock = () => {
    const range = visibleRange(date, view);
    const understaffed = allShifts.filter(
      (s) =>
        isInRange(s, range) &&
        s.capacity > 0 &&
        staffOf(s, allUsers).length < s.capacity * 0.5,
    ).length;
    if (understaffed > 0) {
      setUnderstaffedToLock(understaffed);
      setLockWarningOpen(true);
    } else {
      lockVisible();
    }
  };

  const confirmLock = () => {
    lockVisible();
    setLockWarningOpen(false);
  };

  const unlockVisible = () => {
    const count = setLockInRange(false);
    notify.success(`Odemčeno: ${count} ${plural(count, SHIFT_FORMS)}`);
  };

  const states = allShifts.map((s) => fillState(s, allUsers));
  const tally = (...wanted) => states.filter((s) => wanted.includes(s)).length;
  const totalSlots = allShifts.reduce((sum, s) => sum + s.capacity, 0);
  const filledSlots = allShifts.reduce(
    (sum, s) => sum + Math.min(staffOf(s, allUsers).length, s.capacity),
    0,
  );
  const fillRate =
    totalSlots > 0 ? Math.round((filledSlots / totalSlots) * 100) : 0;

  return (
    <div className={classes.root}>
      <div className={classes.stats}>
        <StatCard
          label='Celkem'
          value={allShifts.length}
          color={COLORS.ink2}
          minWidth={80}
        />
        <StatCard
          label='Neobsazené'
          value={tally('empty')}
          color={STATUS.empty}
          minWidth={80}
        />
        <StatCard
          label='Částečně'
          value={tally('partial')}
          color={STATUS.partial}
          minWidth={80}
        />
        <StatCard
          label='Plně'
          value={tally('full', 'over')}
          color={STATUS.full}
          minWidth={80}
        />
        <StatCard
          label='Obsazenost'
          value={`${fillRate}%`}
          color={COLORS.blue}
          minWidth={80}
        />
      </div>

      <div className={classes.actions}>
        {interestMode && (
          <>
            <Button
              variant='contained'
              onClick={() => autoAssignAll('mrv', 'MRV')}
              size='small'
              style={{
                background: COLORS.violet,
                color: COLORS.onColor,
                boxShadow: 'none',
              }}
            >
              Auto-přiřadit (MRV)
            </Button>
            <Button
              variant='outlined'
              onClick={() => autoAssignAll('greedy', 'Auto-přiřazení')}
              size='small'
              style={{ borderColor: COLORS.green, color: COLORS.green }}
            >
              Auto (Greedy)
            </Button>
            <Button
              variant='outlined'
              onClick={() => autoAssignAll('balanced', 'Auto-přiřazení')}
              size='small'
              style={{ borderColor: COLORS.blue, color: COLORS.blue }}
            >
              Auto (Rovnoměrně)
            </Button>
          </>
        )}
        <Button variant='outlined' onClick={copyWeek} size='small'>
          <FileCopy className={classes.copyIcon} />
          Kopírovat týden
        </Button>
        <Button variant='outlined' onClick={requestLock} size='small'>
          <Lock className={classes.actionIcon} />
          Uzamknout
        </Button>
        <Button variant='outlined' onClick={unlockVisible} size='small'>
          <LockOpen className={classes.actionIcon} />
          Odemknout
        </Button>
        <Button
          variant='outlined'
          onClick={() => exportShiftsToCSV(allShifts, allUsers)}
          size='small'
        >
          <GetApp className={classes.actionIcon} />
          Export CSV
        </Button>
      </div>

      <ConfirmDialog
        open={isLockWarningOpen}
        title='Varování: nedostatečné obsazení'
        confirmLabel='Uzamknout i tak'
        onConfirm={confirmLock}
        onCancel={() => setLockWarningOpen(false)}
      >
        <strong>{understaffedToLock}</strong>{' '}
        {plural(understaffedToLock, UNDERSTAFFED_FORMS)} méně než z 50 %. Přesto
        uzamknout?
      </ConfirmDialog>
    </div>
  );
};

ManagerActions.propTypes = {
  classes: PropTypes.object.isRequired,
  date: PropTypes.instanceOf(Date).isRequired,
  view: PropTypes.string.isRequired,
};

export default withStyles(styles)(ManagerActions);
