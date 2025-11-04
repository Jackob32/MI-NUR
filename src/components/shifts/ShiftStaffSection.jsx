import React, { useState } from 'react';
import PropTypes from 'prop-types';
import Button from '@material-ui/core/Button';
import Grid from '@material-ui/core/Grid';
import Usertable from '../usertable/Usertable';
import Autocomplete from '../autocomplete/Autocomplete';
import { useNotify } from '../notify/Notify';
import { users } from '../../store/app.js';
import { employeeOptions } from '../../store/users.js';

const ShiftStaffSection = ({ draft, setDraft }) => {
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
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: 8,
          marginTop: 12,
        }}
      >
        <div style={{ flex: 1 }}>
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
          style={{ flexShrink: 0, marginTop: 6 }}
        >
          Přidat
        </Button>
      </div>

      <Grid container spacing={8} style={{ marginTop: 8 }}>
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
  draft: PropTypes.shape({ employees: PropTypes.array.isRequired }).isRequired,
  setDraft: PropTypes.func.isRequired,
};

export default ShiftStaffSection;
