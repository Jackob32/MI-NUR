import React, { useState } from 'react';
import PropTypes from 'prop-types';
import moment from 'moment';
import Dialog from '@material-ui/core/Dialog';
import DialogActions from '@material-ui/core/DialogActions';
import DialogContent from '@material-ui/core/DialogContent';
import DialogTitle from '@material-ui/core/DialogTitle';
import Button from '@material-ui/core/Button';
import Typography from '@material-ui/core/Typography';
import Lock from '@material-ui/icons/Lock';
import { formatDuration } from '../../utils/date';
import { INTEREST_LEVELS, levelById } from '../../domain/interest';
import { COLORS, mix } from '../../constants/colors';

const ShiftDetailDialog = ({
  shift,
  currentUserEmail,
  showCapacity,
  showAssignees,
  onInterest,
  onClose,
}) => {
  // Keeps the last shift on screen while the dialog fades out after `shift`
  // is cleared.
  const [shown, setShown] = useState(shift);
  if (shift && shift !== shown) setShown(shift);
  if (!shown) return null;

  const myInterest = (shown.interests || []).find(
    (i) => i.email === currentUserEmail,
  );
  const isMe = (emp) => emp.email === currentUserEmail;

  return (
    <Dialog open={Boolean(shift)} onClose={onClose} maxWidth='sm' fullWidth>
      <DialogTitle>
        {shown.title}
        {shown.locked && (
          <Lock
            style={{
              fontSize: 18,
              marginLeft: 8,
              verticalAlign: 'middle',
              color: COLORS.slate,
            }}
          />
        )}
      </DialogTitle>
      <DialogContent>
        <div
          style={{
            display: 'flex',
            gap: 16,
            flexWrap: 'wrap',
            marginBottom: 16,
          }}
        >
          <div style={{ minWidth: 120 }}>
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
                {shown.employees.length} / {shown.capacity}
                {shown.employees.length >= shown.capacity ? (
                  <span
                    style={{
                      color: COLORS.red,
                      marginLeft: 6,
                      fontSize: '0.75rem',
                    }}
                  >
                    Plné
                  </span>
                ) : (
                  <span
                    style={{
                      color: COLORS.green,
                      marginLeft: 6,
                      fontSize: '0.75rem',
                    }}
                  >
                    Volná místa
                  </span>
                )}
              </Typography>
            </div>
          )}
        </div>

        {shown.note && (
          <div
            style={{
              padding: '8px 12px',
              borderRadius: 8,
              background: '#FFF7ED',
              border: '1px solid #FED7AA',
              marginBottom: 16,
            }}
          >
            <Typography
              variant='caption'
              color='textSecondary'
              style={{ display: 'block', marginBottom: 2 }}
            >
              Poznámka vedoucího
            </Typography>
            <Typography variant='body2'>{shown.note}</Typography>
          </div>
        )}

        {showAssignees && shown.employees.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <Typography
              variant='caption'
              color='textSecondary'
              style={{ display: 'block', marginBottom: 6 }}
            >
              Přiřazení zaměstnanci
            </Typography>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {shown.employees.map((emp) => (
                <span
                  key={emp.email}
                  style={{
                    padding: '3px 10px',
                    borderRadius: 20,
                    fontSize: '0.78rem',
                    background: isMe(emp) ? '#DCFCE7' : COLORS.bg,
                    color: isMe(emp) ? COLORS.green : '#334155',
                    border: isMe(emp)
                      ? '1px solid #86EFAC'
                      : `1px solid ${COLORS.border}`,
                    fontWeight: isMe(emp) ? 700 : 400,
                  }}
                >
                  {emp.firstname} {emp.lastname}
                  {isMe(emp) ? ' (vy)' : ''}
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
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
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
              style={{ marginTop: 8, color: COLORS.slate }}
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
  shift: PropTypes.object,
  currentUserEmail: PropTypes.string,
  showCapacity: PropTypes.bool,
  showAssignees: PropTypes.bool,
  onInterest: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

ShiftDetailDialog.defaultProps = {
  showCapacity: true,
  showAssignees: true,
};

export default ShiftDetailDialog;
