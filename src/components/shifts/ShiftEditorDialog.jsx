import { useState } from 'react';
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
import FileCopy from '@material-ui/icons/FileCopy';
import styles from '../../styles';
import { useNotify } from '../notify/Notify';
import ShiftColorPicker from './ShiftColorPicker';
import ShiftStaffSection from './ShiftStaffSection';
import ShiftInterestsPanel from './ShiftInterestsPanel';
import { shifts, users } from '../../store/app.js';
import { toDatetimeLocal } from '../../utils/date';
import { doubleBooked, parseCapacity, staffOf } from '../../domain/shift';
import { COLORS } from '../../constants/colors';

const editorStyles = (theme) => ({
  ...styles(theme),
  timeRow: { marginTop: 8 },
  note: { marginTop: 16 },
  lockSwitch: { marginTop: 4 },
  deleteButton: { color: COLORS.red, marginRight: 'auto' },
  copyIcon: { fontSize: 15, marginRight: 5 },
});

const ShiftEditorDialog = ({
  classes,
  shift,
  interestMode,
  onSave,
  onDelete,
  onDuplicate,
  onCopyNextWeek,
  onClose,
}) => {
  const notify = useNotify();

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
    const conflicts = doubleBooked(
      saved,
      staffOf(saved, users.get()),
      shifts.get(),
    );
    if (conflicts.length > 0) {
      const names = conflicts
        .map((c) => `${c.firstname} ${c.lastname}`)
        .join(', ');
      notify.error(`Varování: ${names} má překrývající se směnu.`);
    }
    onSave(saved);
  };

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
          className={classes.timeRow}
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
          className={classes.note}
        />

        <FormControlLabel
          className={classes.lockSwitch}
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

        <ShiftStaffSection draft={draft} setDraft={setDraft} />

        {interestMode && (
          <ShiftInterestsPanel draft={draft} setDraft={setDraft} />
        )}
      </DialogContent>

      <DialogActions>
        <Button
          onClick={() => onDelete(draft)}
          className={classes.deleteButton}
        >
          Odstranit
        </Button>
        <Button onClick={() => onDuplicate(draft)}>Duplikovat</Button>
        <Button onClick={() => onCopyNextWeek(draft)}>
          <FileCopy className={classes.copyIcon} />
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
  onClose: PropTypes.func.isRequired,
};

ShiftEditorDialog.defaultProps = {
  interestMode: false,
};

export default withStyles(editorStyles)(ShiftEditorDialog);
