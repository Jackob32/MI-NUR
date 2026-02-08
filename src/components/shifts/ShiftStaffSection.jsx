import { useState } from 'react';
import PropTypes from 'prop-types';
import Button from '@material-ui/core/Button';
import Grid from '@material-ui/core/Grid';
import { withStyles } from '@material-ui/core/styles';
import Usertable from '../usertable/Usertable';
import Autocomplete from '../autocomplete/Autocomplete';
import { useNotify } from '../notify/Notify';
import { useStore } from '../../store/react.jsx';
import { users } from '../../store/app.js';
import { employeeOptions } from '../../store/users.js';
import { staffOf } from '../../domain/shift';

const styles = {
  addRow: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '8px',
    marginTop: 12,
  },
  search: { flex: 1 },
  addButton: { flexShrink: 0, marginTop: 6 },
  staff: { marginTop: 8 },
};

const ShiftStaffSection = ({ classes, draft, setDraft }) => {
  const notify = useNotify();
  const allUsers = useStore(users);
  const [pendingEmployee, setPendingEmployee] = useState(null);

  const add = () => {
    if (!pendingEmployee || !pendingEmployee.value) return;
    const user = pendingEmployee.value;
    if (draft.staffIds.includes(user.id)) {
      notify.error('Tento zaměstnanec je již přiřazen k této směně.');
      return;
    }
    setPendingEmployee(null);
    setDraft({ ...draft, staffIds: [...draft.staffIds, user.id] });
  };

  const remove = (userId) => {
    const shiftId = draft.id;
    setDraft((prev) => ({
      ...prev,
      staffIds: prev.staffIds.filter((id) => id !== userId),
    }));
    // Re-adds just this person, keeping anyone added since. The undo can fire
    // after the editor was reopened on another shift.
    notify.undo('Zaměstnanec odebrán ze směny', () =>
      setDraft((prev) =>
        prev.id === shiftId && !prev.staffIds.includes(userId)
          ? { ...prev, staffIds: [...prev.staffIds, userId] }
          : prev,
      ),
    );
  };

  return (
    <>
      <div className={classes.addRow}>
        <div className={classes.search}>
          <Autocomplete
            value={pendingEmployee}
            onChange={setPendingEmployee}
            id='shift-employee-search'
            label='Přidat zaměstnance'
            options={employeeOptions(allUsers).filter(
              (o) => !draft.staffIds.includes(o.value.id),
            )}
          />
        </div>
        <Button
          variant='contained'
          color='primary'
          onClick={add}
          className={classes.addButton}
        >
          Přidat
        </Button>
      </div>

      <Grid container spacing={8} className={classes.staff}>
        <Grid item xs={12}>
          <Usertable
            data={staffOf(draft, allUsers)}
            onDelete={remove}
            initialRowsPerPage={3}
            compact
          />
        </Grid>
      </Grid>
    </>
  );
};

ShiftStaffSection.propTypes = {
  classes: PropTypes.object.isRequired,
  draft: PropTypes.shape({
    id: PropTypes.number.isRequired,
    staffIds: PropTypes.arrayOf(PropTypes.number).isRequired,
  }).isRequired,
  setDraft: PropTypes.func.isRequired,
};

export default withStyles(styles)(ShiftStaffSection);
