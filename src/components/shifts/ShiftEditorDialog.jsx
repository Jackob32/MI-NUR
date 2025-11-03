import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { withStyles } from '@material-ui/core/styles';
import Dialog from '@material-ui/core/Dialog';
import DialogActions from '@material-ui/core/DialogActions';
import DialogContent from '@material-ui/core/DialogContent';
import DialogTitle from '@material-ui/core/DialogTitle';
import Button from '@material-ui/core/Button';
import Grid from '@material-ui/core/Grid';
import Input from '@material-ui/core/Input';
import InputLabel from '@material-ui/core/InputLabel';
import FormControl from '@material-ui/core/FormControl';
import FormControlLabel from '@material-ui/core/FormControlLabel';
import Switch from '@material-ui/core/Switch';
import TextField from '@material-ui/core/TextField';
import Typography from '@material-ui/core/Typography';
import FileCopy from '@material-ui/icons/FileCopy';
import styles from '../../styles';
import Usertable from '../usertable/Usertable';
import Autocomplete from '../autocomplete/Autocomplete';
import { useNotify } from '../notify/Notify';
import ShiftColorPicker from './ShiftColorPicker';
import { users as seedUsers } from '../../seed.js';
import { shifts, users } from '../../store/app.js';
import { employeeOptions } from '../../store/users.js';
import { toDatetimeLocal } from '../../functions';
import { doubleBooked, parseCapacity } from '../../domain/shift';
import { levelById, isEligible, byPreference } from '../../domain/interest';
import { COLORS } from '../../constants/colors';

const findUser = (email) =>
  users.get().find((u) => u.email === email) ||
  seedUsers.find((u) => u.email === email);

const ShiftEditorDialog = ({
  classes,
  shift,
  interestMode,
  onSave,
  onDelete,
  onDuplicate,
  onCopyNextWeek,
  onAutoAssign,
  onClose,
}) => {
  const notify = useNotify();
  const [pendingEmployee, setPendingEmployee] = useState(null);

  // Every open hands over a fresh copy of the stored shift. The draft outlives
  // `shift` being cleared so the dialog keeps its content while fading out.
  const [draft, setDraft] = useState(shift);
  const [prevShift, setPrevShift] = useState(shift);
  if (shift !== prevShift) {
    setPrevShift(shift);
    if (shift) setDraft(shift);
  }
  if (!draft) return null;

  const update = (changes) => setDraft((prev) => ({ ...prev, ...changes }));

  const handleChange = (prop) => (event) => {
    let val = event.target.value;
    if (val === 'false') val = false;
    if (val === 'true') val = true;
    if (event.target.type === 'datetime-local') val = new Date(val);
    update({ [prop]: val });
  };

  const handleAdd = () => {
    if (!pendingEmployee || !pendingEmployee.value) return;
    const user = pendingEmployee.value;
    if (draft.employees.some((e) => e.email === user.email)) {
      notify.error('Tento zaměstnanec je již přiřazen k této směně.');
      return;
    }
    setPendingEmployee(null);
    setDraft({ ...draft, employees: [...draft.employees, user] });
  };

  const handleRemove = (id) => {
    const { id: shiftId, employees: before } = draft;
    update({ employees: before.filter((e) => e.id !== id) });
    // The undo can fire after the editor was reopened on another shift.
    notify.undo('Zaměstnanec odebrán ze směny', () =>
      setDraft((prev) =>
        prev.id === shiftId ? { ...prev, employees: before } : prev,
      ),
    );
  };

  const handleSave = () => {
    const capacity = parseCapacity(draft.capacity);
    if (!capacity) {
      notify.error('Kapacita musí být celé číslo alespoň 1.');
      return;
    }
    const saved = { ...draft, capacity };
    const start = new Date(saved.start);
    const end = new Date(saved.end);
    // a cleared datetime field yields an Invalid Date, which compares as false
    if (isNaN(start) || isNaN(end) || start >= end) {
      notify.error('Začátek směny musí být před koncem.');
      return;
    }
    const conflicts = doubleBooked(saved, saved.employees, shifts.get());
    if (conflicts.length > 0) {
      const names = conflicts
        .map((c) => `${c.firstname} ${c.lastname}`)
        .join(', ');
      notify.error(`Varování: ${names} má překrývající se směnu.`);
    }
    onSave(saved);
  };

  const handleAssignFromInterest = (email) => {
    const user = findUser(email);
    if (!user) return;
    if (draft.employees.some((e) => e.email === email)) {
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

  // Clearing interests is saved at once, not with the rest of the draft.
  const handleClearInterests = () => {
    const stored = shifts.get().find((x) => x.id === draft.id);
    if (stored) {
      shifts.update({ ...stored, interests: [] });
      update({ interests: [] });
    }
    notify.success('Zájmy směny byly vymazány');
  };

  const handleAutoAssign = (strategy) => {
    const employees = onAutoAssign(strategy, draft);
    if (employees) setDraft({ ...draft, employees });
  };

  const interests = draft.interests || [];

  return (
    <Dialog
      open={Boolean(shift)}
      onClose={onClose}
      aria-labelledby='edit-shift-dialog-title'
      maxWidth='md'
      fullWidth
      scroll='paper'
    >
      <DialogTitle id='edit-shift-dialog-title'>
        Úprava směny: {draft.title || ''}
      </DialogTitle>
      <DialogContent>
        <FormControl fullWidth className={classes.formControl}>
          <InputLabel htmlFor='edit-title'>Název směny</InputLabel>
          <Input
            id='edit-title'
            type='text'
            value={draft.title || ''}
            onChange={handleChange('title')}
            autoFocus
          />
        </FormControl>

        <Grid
          container
          spacing={16}
          alignItems='flex-end'
          style={{ marginTop: 8 }}
        >
          <Grid item md={4} xs={12}>
            <FormControl fullWidth className={classes.formControl}>
              <InputLabel htmlFor='edit-start'>Začátek</InputLabel>
              <Input
                id='edit-start'
                type='datetime-local'
                value={toDatetimeLocal(draft.start)}
                onChange={handleChange('start')}
              />
            </FormControl>
          </Grid>
          <Grid item md={4} xs={12}>
            <FormControl fullWidth className={classes.formControl}>
              <InputLabel htmlFor='edit-end'>Konec</InputLabel>
              <Input
                id='edit-end'
                type='datetime-local'
                value={toDatetimeLocal(draft.end)}
                onChange={handleChange('end')}
              />
            </FormControl>
          </Grid>
          <Grid item md={4} xs={12}>
            <FormControl fullWidth className={classes.formControl}>
              <InputLabel htmlFor='edit-capacity'>Kapacita</InputLabel>
              <Input
                id='edit-capacity'
                type='number'
                inputProps={{ min: 1 }}
                value={draft.capacity || ''}
                onChange={handleChange('capacity')}
              />
            </FormControl>
          </Grid>
        </Grid>

        <TextField
          id='edit-note'
          label='Poznámka'
          placeholder='Volitelná poznámka ke směně…'
          multiline
          rows={2}
          margin='normal'
          variant='outlined'
          fullWidth
          value={draft.note || ''}
          onChange={handleChange('note')}
          style={{ marginTop: 16 }}
        />

        <FormControlLabel
          style={{ marginTop: 4 }}
          control={
            <Switch
              color='primary'
              checked={!!draft.locked}
              onChange={(e) => update({ locked: e.target.checked })}
            />
          }
          label={
            draft.locked
              ? 'Uzamčeno — zaměstnanci se nemohou přihlásit ani odhlásit'
              : 'Odemčeno'
          }
        />

        <ShiftColorPicker
          value={draft.color}
          onChange={(color) => update({ color })}
          label='Barva směny (prázdné = automatická dle obsazenosti)'
          autoTitle='Auto (podle obsazenosti)'
        />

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
              onSubmit={handleAdd}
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
            onClick={handleAdd}
            style={{ flexShrink: 0, marginTop: 6 }}
          >
            Přidat
          </Button>
        </div>

        <Grid container spacing={8} style={{ marginTop: 8 }}>
          <Grid item xs={12}>
            <Usertable
              data={draft.employees || []}
              onDelete={handleRemove}
              initialRowsPerPage={3}
              compact
            />
          </Grid>
        </Grid>

        {interestMode && (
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
                    onClick={() => handleAutoAssign('greedy')}
                  >
                    Přiřadit dle zájmu
                  </Button>
                  <Button
                    size='small'
                    color='primary'
                    onClick={() => handleAutoAssign('balanced')}
                  >
                    Rovnoměrně
                  </Button>
                  <Button
                    size='small'
                    onClick={handleClearInterests}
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
                {[...interests].sort(byPreference).map((i) => {
                  const isAssigned = draft.employees.some(
                    (e) => e.email === i.email,
                  );
                  const canAssign = isEligible(i.level) && !isAssigned;
                  const color = levelById(i.level)?.color || COLORS.ink3;
                  return (
                    <div
                      key={i.email}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '7px 10px',
                        borderRadius: 8,
                        background: COLORS.subtle,
                        border: `1px solid ${COLORS.border}`,
                        fontFamily: 'inherit',
                      }}
                    >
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
                        {i.firstname} {i.lastname}
                      </span>
                      <span
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          fontFamily: 'inherit',
                          color,
                        }}
                      >
                        {levelById(i.level)?.label || i.level}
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
                      ) : canAssign ? (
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
                          onClick={() => handleAssignFromInterest(i.email)}
                        >
                          Přiřadit
                        </Button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </DialogContent>

      <DialogActions>
        <Button
          onClick={() => onDelete(draft)}
          style={{ color: COLORS.red, marginRight: 'auto' }}
        >
          Odstranit
        </Button>
        <Button onClick={() => onDuplicate(draft)}>Duplikovat</Button>
        <Button onClick={() => onCopyNextWeek(draft)}>
          <FileCopy style={{ fontSize: 15, marginRight: 5 }} />
          Na příští týden
        </Button>
        <Button onClick={onClose}>Zrušit</Button>
        <Button
          variant='contained'
          onClick={handleSave}
          color='primary'
          disabled={!draft.title}
        >
          Uložit
        </Button>
      </DialogActions>
    </Dialog>
  );
};

ShiftEditorDialog.propTypes = {
  classes: PropTypes.object.isRequired,
  shift: PropTypes.object,
  interestMode: PropTypes.bool,
  onSave: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
  onDuplicate: PropTypes.func.isRequired,
  onCopyNextWeek: PropTypes.func.isRequired,
  onAutoAssign: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

ShiftEditorDialog.defaultProps = {
  interestMode: false,
};

export default withStyles(styles)(ShiftEditorDialog);
