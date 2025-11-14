import PropTypes from 'prop-types';
import Button from '@material-ui/core/Button';
import { withStyles } from '@material-ui/core/styles';
import { useNotify } from '../notify/Notify';
import { useStore } from '../../store/react.jsx';
import { shifts, users } from '../../store/app.js';
import { doubleBooked, interestsOf, staffOf } from '../../domain/shift';
import { autoAssign } from '../../domain/assign';
import { levelById, isEligible, byPreference } from '../../domain/interest';
import { COLORS } from '../../constants/colors';

const styles = {
  root: { marginTop: 20 },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  title: {
    fontFamily: 'inherit',
    fontSize: '0.8rem',
    fontWeight: 600,
    color: COLORS.ink2,
  },
  headerActions: { display: 'flex', gap: '4px' },
  clearButton: { color: COLORS.ink3 },
  empty: {
    padding: '10px 14px',
    borderRadius: 8,
    background: COLORS.subtle,
    border: `1px solid ${COLORS.border}`,
  },
  emptyText: {
    fontFamily: 'inherit',
    fontSize: '0.82rem',
    color: COLORS.ink3,
  },
  list: { display: 'flex', flexDirection: 'column', gap: '4px' },
  row: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '7px 10px',
    borderRadius: 8,
    background: COLORS.subtle,
    border: `1px solid ${COLORS.border}`,
    fontFamily: 'inherit',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: '50%',
    flexShrink: 0,
  },
  name: {
    flex: 1,
    fontSize: '0.83rem',
    fontWeight: 500,
    color: COLORS.ink1,
    fontFamily: 'inherit',
  },
  level: {
    fontSize: '0.75rem',
    fontWeight: 600,
    fontFamily: 'inherit',
  },
  assigned: {
    fontSize: '0.72rem',
    color: COLORS.green,
    fontWeight: 600,
    fontFamily: 'inherit',
  },
  assignButton: {
    minWidth: 'auto',
    padding: '2px 8px',
    fontSize: '0.72rem',
    height: 26,
  },
};

const InterestRow = ({ classes, interest, isAssigned, onAssign }) => {
  const level = levelById(interest.level);
  const color = level?.color || COLORS.ink3;
  return (
    <div className={classes.row}>
      <span className={classes.dot} style={{ background: color }} />
      <span className={classes.name}>
        {interest.user.firstname} {interest.user.lastname}
      </span>
      <span className={classes.level} style={{ color }}>
        {level?.label || interest.level}
      </span>
      {isAssigned ? (
        <span className={classes.assigned}>✓ Přiřazen</span>
      ) : isEligible(interest.level) ? (
        <Button
          size='small'
          variant='outlined'
          color='primary'
          className={classes.assignButton}
          onClick={onAssign}
        >
          Přiřadit
        </Button>
      ) : null}
    </div>
  );
};

InterestRow.propTypes = {
  classes: PropTypes.object.isRequired,
  interest: PropTypes.object.isRequired,
  isAssigned: PropTypes.bool.isRequired,
  onAssign: PropTypes.func.isRequired,
};

const ShiftInterestsPanel = ({ classes, draft, setDraft }) => {
  const notify = useNotify();
  const allUsers = useStore(users);
  const interests = interestsOf(draft, allUsers);
  const isAssigned = (user) => draft.staffIds.includes(user.id);

  const assign = (user) => {
    if (isAssigned(user)) {
      notify.error('Tento zaměstnanec je již přiřazen.');
      return;
    }
    if (staffOf(draft, allUsers).length >= draft.capacity) {
      notify.error('Směna je plně obsazena.');
      return;
    }
    if (doubleBooked(draft, [user], shifts.get()).length > 0) {
      notify.error(
        `${user.firstname} ${user.lastname} má překrývající se směnu.`,
      );
      return;
    }
    setDraft((prev) => ({ ...prev, staffIds: [...prev.staffIds, user.id] }));
    notify.success(`${user.firstname} ${user.lastname} přidán/a`);
  };

  // The new staff is stored at once, unlike manual adds that wait for Uložit.
  const autoAssignDraft = (strategy) => {
    const stored = shifts.get();
    const index = stored.findIndex((s) => s.id === draft.id);
    if (index < 0) return;
    if (draft.locked) {
      notify.error('Směna je uzamčena.');
      return;
    }
    // the draft, with its unsaved staff, stands in for the stored shift
    const run = autoAssign(
      stored.map((s) => (s.id === draft.id ? draft : s)),
      allUsers,
      { strategy, only: new Set([draft.id]) },
    );
    const { staffIds } = run.shifts[index];
    shifts.update({ ...stored[index], staffIds });
    notify.success(`Nová přiřazení: ${run.assigned}`);
    setDraft({ ...draft, staffIds });
  };

  // Clearing interests is saved at once, not with the rest of the draft.
  const clearInterests = () => {
    const stored = shifts.get().find((s) => s.id === draft.id);
    if (stored) {
      shifts.update({ ...stored, interests: [] });
      setDraft((prev) => ({ ...prev, interests: [] }));
    }
    notify.success('Zájmy směny byly vymazány');
  };

  return (
    <div className={classes.root}>
      <div className={classes.header}>
        <span className={classes.title}>
          Vyjádřené zájmy ({interests.length})
        </span>
        {interests.length > 0 && (
          <div className={classes.headerActions}>
            <Button
              size='small'
              color='primary'
              onClick={() => autoAssignDraft('greedy')}
            >
              Přiřadit dle zájmu
            </Button>
            <Button
              size='small'
              color='primary'
              onClick={() => autoAssignDraft('balanced')}
            >
              Rovnoměrně
            </Button>
            <Button
              size='small'
              onClick={clearInterests}
              className={classes.clearButton}
            >
              Vymazat vše
            </Button>
          </div>
        )}
      </div>

      {interests.length === 0 ? (
        <div className={classes.empty}>
          <span className={classes.emptyText}>
            Žádné vyjádřené zájmy pro tuto směnu.
          </span>
        </div>
      ) : (
        <div className={classes.list}>
          {[...interests].sort(byPreference).map((i) => (
            <InterestRow
              key={i.user.id}
              classes={classes}
              interest={i}
              isAssigned={isAssigned(i.user)}
              onAssign={() => assign(i.user)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

ShiftInterestsPanel.propTypes = {
  classes: PropTypes.object.isRequired,
  draft: PropTypes.shape({
    id: PropTypes.number.isRequired,
    // a string while the capacity field is being edited
    capacity: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    locked: PropTypes.bool,
    staffIds: PropTypes.arrayOf(PropTypes.number).isRequired,
    interests: PropTypes.array.isRequired,
  }).isRequired,
  setDraft: PropTypes.func.isRequired,
};

export default withStyles(styles)(ShiftInterestsPanel);
