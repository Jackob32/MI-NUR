import React from 'react';
import PropTypes from 'prop-types';
import Button from '@material-ui/core/Button';
import { useNotify } from '../notify/Notify';
import { shifts, users } from '../../store/app.js';
import { doubleBooked } from '../../domain/shift';
import { autoAssign } from '../../domain/assign';
import { levelById, isEligible, byPreference } from '../../domain/interest';
import { COLORS } from '../../constants/colors';

const rowStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  padding: '7px 10px',
  borderRadius: 8,
  background: COLORS.subtle,
  border: `1px solid ${COLORS.border}`,
  fontFamily: 'inherit',
};

const InterestRow = ({ interest, isAssigned, onAssign }) => {
  const level = levelById(interest.level);
  const color = level?.color || COLORS.ink3;
  return (
    <div style={rowStyle}>
      <span
        style={{
          width: 8,
          height: 8,
          borderRadius: '50%',
          flexShrink: 0,
          background: color,
        }}
      />
      <span
        style={{
          flex: 1,
          fontSize: '0.83rem',
          fontWeight: 500,
          color: COLORS.ink1,
          fontFamily: 'inherit',
        }}
      >
        {interest.firstname} {interest.lastname}
      </span>
      <span
        style={{
          fontSize: '0.75rem',
          fontWeight: 600,
          fontFamily: 'inherit',
          color,
        }}
      >
        {level?.label || interest.level}
      </span>
      {isAssigned ? (
        <span
          style={{
            fontSize: '0.72rem',
            color: COLORS.green,
            fontWeight: 600,
            fontFamily: 'inherit',
          }}
        >
          ✓ Přiřazen
        </span>
      ) : isEligible(interest.level) ? (
        <Button
          size='small'
          variant='outlined'
          color='primary'
          style={{
            minWidth: 'auto',
            padding: '2px 8px',
            fontSize: '0.72rem',
            height: 26,
          }}
          onClick={onAssign}
        >
          Přiřadit
        </Button>
      ) : null}
    </div>
  );
};

InterestRow.propTypes = {
  interest: PropTypes.object.isRequired,
  isAssigned: PropTypes.bool.isRequired,
  onAssign: PropTypes.func.isRequired,
};

const ShiftInterestsPanel = ({ draft, setDraft }) => {
  const notify = useNotify();
  const interests = draft.interests || [];
  const isAssigned = (email) => draft.employees.some((e) => e.email === email);

  const assign = (email) => {
    const user = users.known().find((u) => u.email === email);
    if (!user) return;
    if (isAssigned(email)) {
      notify.error('Tento zaměstnanec je již přiřazen.');
      return;
    }
    if (draft.employees.length >= draft.capacity) {
      notify.error('Směna je plně obsazena.');
      return;
    }
    if (doubleBooked(draft, [user], shifts.get()).length > 0) {
      notify.error(
        `${user.firstname} ${user.lastname} má překrývající se směnu.`,
      );
      return;
    }
    setDraft((prev) => ({ ...prev, employees: [...prev.employees, user] }));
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
      users.known(),
      { strategy, only: new Set([draft.id]) },
    );
    const { employees } = run.shifts[index];
    shifts.update({ ...stored[index], employees });
    notify.success(`Nová přiřazení: ${run.assigned}`);
    setDraft({ ...draft, employees });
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
    <div style={{ marginTop: 20 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 8,
        }}
      >
        <span
          style={{
            fontFamily: 'inherit',
            fontSize: '0.8rem',
            fontWeight: 600,
            color: COLORS.ink2,
          }}
        >
          Vyjádřené zájmy ({interests.length})
        </span>
        {interests.length > 0 && (
          <div style={{ display: 'flex', gap: 4 }}>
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
              style={{ color: COLORS.ink3 }}
            >
              Vymazat vše
            </Button>
          </div>
        )}
      </div>

      {interests.length === 0 ? (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: 8,
            background: COLORS.subtle,
            border: `1px solid ${COLORS.border}`,
          }}
        >
          <span
            style={{
              fontFamily: 'inherit',
              fontSize: '0.82rem',
              color: COLORS.ink3,
            }}
          >
            Žádné vyjádřené zájmy pro tuto směnu.
          </span>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {[...interests].sort(byPreference).map((i) => (
            <InterestRow
              key={i.email}
              interest={i}
              isAssigned={isAssigned(i.email)}
              onAssign={() => assign(i.email)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

ShiftInterestsPanel.propTypes = {
  draft: PropTypes.shape({
    employees: PropTypes.array.isRequired,
    interests: PropTypes.array,
  }).isRequired,
  setDraft: PropTypes.func.isRequired,
};

export default ShiftInterestsPanel;
