import { useState } from 'react';
import PropTypes from 'prop-types';
import moment from 'moment';
import Dialog from '@material-ui/core/Dialog';
import DialogActions from '@material-ui/core/DialogActions';
import DialogContent from '@material-ui/core/DialogContent';
import DialogTitle from '@material-ui/core/DialogTitle';
import Button from '@material-ui/core/Button';
import TextField from '@material-ui/core/TextField';
import Typography from '@material-ui/core/Typography';
import FormControlLabel from '@material-ui/core/FormControlLabel';
import Checkbox from '@material-ui/core/Checkbox';
import { withStyles } from '@material-ui/core/styles';
import { useNotify } from '../notify/Notify';
import { parseCapacity } from '../../domain/shift';
import ShiftColorPicker from './ShiftColorPicker';

const clampWeeks = (value) =>
  Math.max(1, Math.min(12, parseInt(value, 10) || 1));

const styles = {
  repeatRow: {
    marginTop: 12,
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    flexWrap: 'wrap',
  },
  weeks: { width: 110 },
};

const CreateShiftDialog = ({ classes, slot, onCreate, onClose }) => {
  const notify = useNotify();
  const [title, setTitle] = useState('');
  const [capacity, setCapacity] = useState('');
  const [color, setColor] = useState(null);
  const [repeat, setRepeat] = useState(false);
  // raw text, clamped on use: clamping per keystroke made the field untypeable
  const [repeatWeeks, setRepeatWeeks] = useState('1');
  const weeks = repeat ? clampWeeks(repeatWeeks) : 1;
  const trimmedTitle = title.trim();

  // The form clears as soon as the dialog closes, however it was closed (the
  // parent only clears `slot`). The colour is kept on cancel and cleared only
  // after a create.
  const [prevSlot, setPrevSlot] = useState(slot);
  if (slot !== prevSlot) {
    setPrevSlot(slot);
    if (!slot) {
      setTitle('');
      setCapacity('');
      setRepeat(false);
      setRepeatWeeks('1');
    }
  }

  const handleCreate = () => {
    const parsed = parseCapacity(capacity);
    if (!trimmedTitle || !parsed) return;
    if (new Date(slot.start) >= new Date(slot.end)) {
      notify.error('Začátek směny musí být před koncem.');
      return;
    }
    const draft = {
      start: slot.start,
      end: slot.end,
      title: trimmedTitle,
      capacity: parsed,
      note: '',
      locked: false,
      staffIds: [],
      interests: [],
      color: color || null,
    };
    setColor(null);
    onCreate(draft, weeks);
  };

  return (
    <Dialog
      open={Boolean(slot)}
      onClose={onClose}
      aria-labelledby='create-dialog-title'
    >
      <DialogTitle id='create-dialog-title'>Nová směna</DialogTitle>
      <DialogContent>
        {slot && (
          <Typography variant='body2' color='textSecondary'>
            {moment(slot.start).format('dddd D. M. HH:mm')}
            {' – '}
            {moment(slot.end).format('HH:mm')}
          </Typography>
        )}
        <TextField
          autoFocus
          label='Název směny'
          type='text'
          fullWidth
          margin='normal'
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <TextField
          label='Kapacita'
          type='number'
          fullWidth
          margin='normal'
          inputProps={{ min: 1 }}
          value={capacity}
          onChange={(e) => setCapacity(e.target.value)}
        />

        <div className={classes.repeatRow}>
          <FormControlLabel
            control={
              <Checkbox
                checked={repeat}
                onChange={(e) => setRepeat(e.target.checked)}
                color='primary'
              />
            }
            label='Opakovat týdně'
          />
          {repeat && (
            <TextField
              label='Počet týdnů'
              type='number'
              value={repeatWeeks}
              onChange={(e) => setRepeatWeeks(e.target.value)}
              onBlur={() => setRepeatWeeks(String(weeks))}
              inputProps={{ min: 1, max: 12 }}
              className={classes.weeks}
              margin='none'
            />
          )}
        </div>

        <ShiftColorPicker
          value={color}
          onChange={setColor}
          label='Barva (prázdné = auto)'
          autoTitle='Auto'
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Zrušit</Button>
        <Button
          onClick={handleCreate}
          color='primary'
          variant='contained'
          disabled={!trimmedTitle || !parseCapacity(capacity)}
        >
          {weeks > 1 ? `Vytvořit (${weeks}×)` : 'Vytvořit'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

CreateShiftDialog.propTypes = {
  classes: PropTypes.object.isRequired,
  slot: PropTypes.shape({
    start: PropTypes.instanceOf(Date).isRequired,
    end: PropTypes.instanceOf(Date).isRequired,
  }),
  onCreate: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default withStyles(styles)(CreateShiftDialog);
