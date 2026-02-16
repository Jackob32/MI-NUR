import { useState } from 'react';
import PropTypes from 'prop-types';
import moment from 'moment';
import { withStyles } from '@material-ui/core/styles';
import Dialog from '@material-ui/core/Dialog';
import DialogActions from '@material-ui/core/DialogActions';
import DialogContent from '@material-ui/core/DialogContent';
import DialogTitle from '@material-ui/core/DialogTitle';
import Button from '@material-ui/core/Button';
import Typography from '@material-ui/core/Typography';
import Lock from '@material-ui/icons/Lock';
import { formatDuration } from '../../utils/date';
import { INTEREST_LEVELS, levelById } from '../../domain/interest';
import { isFull, staffOf } from '../../domain/shift';
import { useStore } from '../../store/react.jsx';
import { users } from '../../store/app.js';
import { COLORS, mix } from '../../constants/colors';

const styles = {
  lockIcon: {
    fontSize: 18,
    marginLeft: 8,
    verticalAlign: 'middle',
    color: COLORS.slate,
  },
  facts: {
    display: 'flex',
    gap: '16px',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  timeFact: { minWidth: 120 },
  availability: { marginLeft: 6, fontSize: '0.75rem' },
  full: { color: COLORS.red },
  open: { color: COLORS.green },
  note: {
    padding: '8px 12px',
    borderRadius: 8,
    background: COLORS.noteBg,
    border: `1px solid ${COLORS.noteBorder}`,
    marginBottom: 16,
  },
  noteLabel: { display: 'block', marginBottom: 2 },
  assignees: { marginBottom: 16 },
  assigneesLabel: { display: 'block', marginBottom: 6 },
  chips: { display: 'flex', flexWrap: 'wrap', gap: '6px' },
  chip: {
    padding: '3px 10px',
    borderRadius: 20,
    fontSize: '0.78rem',
    background: COLORS.bg,
    color: COLORS.ink1Soft,
    border: `1px solid ${COLORS.border}`,
    fontWeight: 400,
  },
  mineChip: {
    background: COLORS.mineBg,
    color: COLORS.green,
    border: `1px solid ${COLORS.mineBorder}`,
    fontWeight: 700,
  },
  levels: { display: 'flex', gap: '10px', flexWrap: 'wrap' },
  removeInterest: { marginTop: 8, color: COLORS.slate },
};

const ShiftDetailDialog = ({
  classes,
  shift,
  currentUserId,
  showCapacity = true,
  showAssignees = true,
  onInterest,
  onClose,
}) => {
  // Keeps the last shift on screen while the dialog fades out after `shift`
  // is cleared.
  const [shown, setShown] = useState(shift);
  const allUsers = useStore(users);
  if (shift && shift !== shown) setShown(shift);
  if (!shown) return null;

  const staff = staffOf(shown, allUsers);
  const myInterest = shown.interests.find((i) => i.userId === currentUserId);
  const isMe = (user) => user.id === currentUserId;

  return (
    <Dialog
      open={Boolean(shift)}
      onClose={onClose}
      aria-labelledby='shift-detail-title'
      maxWidth='sm'
      fullWidth
    >
      <DialogTitle id='shift-detail-title'>
        {shown.title}
        {shown.locked && (
          <Lock className={classes.lockIcon} titleAccess='Uzamčeno' />
        )}
      </DialogTitle>
      <DialogContent>
        <div className={classes.facts}>
          <div className={classes.timeFact}>
            <Typography variant='caption' color='textSecondary'>
              Čas
            </Typography>
            <Typography variant='body2'>
              {moment(shown.start).format('dd D.M. HH:mm')} –{' '}
              {moment(shown.end).format('HH:mm')}
            </Typography>
            <Typography variant='caption' color='textSecondary'>
              ({formatDuration(shown.start, shown.end)})
            </Typography>
          </div>
          {showCapacity && (
            <div>
              <Typography variant='caption' color='textSecondary'>
                Obsazenost
              </Typography>
              <Typography variant='body2'>
                {staff.length} / {shown.capacity}
                {isFull(shown, allUsers) ? (
                  <span className={`${classes.availability} ${classes.full}`}>
                    Plné
                  </span>
                ) : (
                  <span className={`${classes.availability} ${classes.open}`}>
                    Volná místa
                  </span>
                )}
              </Typography>
            </div>
          )}
        </div>

        {shown.note && (
          <div className={classes.note}>
            <Typography
              variant='caption'
              color='textSecondary'
              className={classes.noteLabel}
            >
              Poznámka vedoucího
            </Typography>
            <Typography variant='body2'>{shown.note}</Typography>
          </div>
        )}

        {showAssignees && staff.length > 0 && (
          <div className={classes.assignees}>
            <Typography
              variant='caption'
              color='textSecondary'
              className={classes.assigneesLabel}
            >
              Přiřazení zaměstnanci
            </Typography>
            <div className={classes.chips}>
              {staff.map((user) => (
                <span
                  key={user.id}
                  className={
                    isMe(user)
                      ? `${classes.chip} ${classes.mineChip}`
                      : classes.chip
                  }
                >
                  {user.firstname} {user.lastname}
                  {isMe(user) ? ' (vy)' : ''}
                </span>
              ))}
            </div>
          </div>
        )}

        <div>
          <Typography variant='subtitle2' gutterBottom>
            {myInterest
              ? `Váš zájem: ${levelById(myInterest.level)?.label || myInterest.level}`
              : 'Vyjádřit zájem o tuto směnu:'}
          </Typography>
          <div className={classes.levels}>
            {INTEREST_LEVELS.map((opt) => {
              const selected = myInterest && myInterest.level === opt.id;
              return (
                <Button
                  key={opt.id}
                  variant={selected ? 'contained' : 'outlined'}
                  onClick={() => onInterest(opt.id)}
                  style={{
                    background: selected
                      ? mix(opt.color, COLORS.surface, 0.85)
                      : undefined,
                    borderColor: mix(opt.color, COLORS.surface, 0.55),
                    color: opt.color,
                    fontWeight: selected ? 700 : 400,
                  }}
                >
                  {opt.label}
                </Button>
              );
            })}
          </div>
          {myInterest && (
            <Button
              size='small'
              className={classes.removeInterest}
              onClick={() => onInterest(null)}
            >
              Odebrat zájem
            </Button>
          )}
        </div>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Zavřít</Button>
      </DialogActions>
    </Dialog>
  );
};

ShiftDetailDialog.propTypes = {
  classes: PropTypes.object.isRequired,
  shift: PropTypes.object,
  currentUserId: PropTypes.number,
  showCapacity: PropTypes.bool,
  showAssignees: PropTypes.bool,
  onInterest: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default withStyles(styles)(ShiftDetailDialog);
