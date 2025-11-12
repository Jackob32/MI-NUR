import { useState } from 'react';
import PropTypes from 'prop-types';
import Button from '@material-ui/core/Button';
import Grid from '@material-ui/core/Grid';
import { withStyles } from '@material-ui/core/styles';
import Usertable from '../usertable/Usertable';
import Autocomplete from '../autocomplete/Autocomplete';
import { useNotify } from '../notify/Notify';
import { users } from '../../store/app.js';
import { employeeOptions } from '../../store/users.js';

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
  const [pendingEmployee, setPendingEmployee] = useState(null);

  const add = () => {
    if (!pendingEmployee || !pendingEmployee.value) return;
    const user = pendingEmployee.value;
    if (draft.employees.some((e) => e.email === user.email)) {
      notify.error('Tento zaměstnanec je již přiřazen k této směně.');
      return;
    }
    setPendingEmployee(null);
    setDraft({ ...draft, employees: [...draft.employees, user] });
  };

  const remove = (id) => {
    const { id: shiftId, employees: before } = draft;
    setDraft((prev) => ({
      ...prev,
      employees: before.filter((e) => e.id !== id),
    }));
    // The undo can fire after the editor was reopened on another shift.
    notify.undo('Zaměstnanec odebrán ze směny', () =>
      setDraft((prev) =>
        prev.id === shiftId ? { ...prev, employees: before } : prev,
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
            onSubmit={add}
            id='shift-employee-search'
            label='Přidat zaměstnance'
            options={employeeOptions(users.get()).filter(
              (o) => !draft.employees.some((e) => e.email === o.value.email),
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
            data={draft.employees || []}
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
    employees: PropTypes.array.isRequired,
  }).isRequired,
  setDraft: PropTypes.func.isRequired,
};

export default withStyles(styles)(ShiftStaffSection);
