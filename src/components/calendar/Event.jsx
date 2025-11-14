import PropTypes from 'prop-types';
import { withStyles } from '@material-ui/core/styles';
import Lock from '@material-ui/icons/Lock';
import CheckCircle from '@material-ui/icons/CheckCircle';
import { formatDuration } from '../../utils/date';
import { levelById } from '../../domain/interest';
import { interestsOf, staffOf } from '../../domain/shift';
import { useStore } from '../../store/react.jsx';
import { users } from '../../store/app.js';
import { COLORS, alpha, mix } from '../../constants/colors';

const styles = {
  wrap: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    padding: '4px 7px 5px',
    overflow: 'hidden',
  },
  topRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
    marginBottom: 2,
    minWidth: 0,
  },
  badge: {
    flexShrink: 0,
    height: 20,
    minWidth: 32,
    borderRadius: 20,
    background: alpha(COLORS.onColor, 0.28),
    border: `1px solid ${alpha(COLORS.onColor, 0.35)}`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '10px',
    fontWeight: 700,
    color: 'inherit',
    letterSpacing: '0.02em',
    padding: '0 5px',
  },
  /* Amber dot — someone has positive interest but isn't assigned yet */
  wantDot: {
    width: 8,
    height: 8,
    borderRadius: '50%',
    background: COLORS.interestPending,
    flexShrink: 0,
    boxShadow: `0 0 0 2px ${alpha(COLORS.interestPending, 0.4)}`,
  },
  lockIcon: {
    fontSize: 13,
    opacity: 0.7,
    flexShrink: 0,
  },
  mineIcon: {
    fontSize: 15,
    flexShrink: 0,
  },
  title: {
    fontWeight: 700,
    fontSize: '0.82rem',
    color: 'inherit',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    lineHeight: 1.2,
    flex: 1,
  },
  meta: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    marginTop: 2,
    borderTop: `1px solid ${alpha(COLORS.onColor, 0.18)}`,
    paddingTop: 2,
  },
  duration: {
    fontSize: '0.68rem',
    opacity: 0.7,
    fontWeight: 600,
    flexShrink: 0,
  },
  note: {
    fontSize: '0.72rem',
    opacity: 0.8,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    flex: 1,
  },
  interestRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    marginTop: 2,
    flexWrap: 'wrap',
  },
  chip: {
    fontSize: '0.62rem',
    fontWeight: 700,
    borderRadius: 4,
    padding: '1px 4px',
  },
  /* Light tile = my interest only (see shiftTileStyle) */
  tentative: {
    '& $badge': {
      background: alpha(COLORS.ink1, 0.06),
      border: '1px solid currentColor',
    },
    '& $meta': { borderTopColor: alpha(COLORS.ink1, 0.12) },
  },
};

function InterestChip({ classes, level, count, light }) {
  const cfg = levelById(level);
  if (!cfg || count === 0) return null;
  return (
    <span
      className={classes.chip}
      style={{
        // the chip palette is tuned for dark tiles; on a light tile use the text colour
        color: light ? 'inherit' : mix(cfg.color, COLORS.onColor, 0.55),
        background: light
          ? alpha(COLORS.ink1, 0.07)
          : alpha(COLORS.onColor, 0.12),
      }}
    >
      {cfg.symbol}
      {count}
    </span>
  );
}

InterestChip.propTypes = {
  classes: PropTypes.object.isRequired,
  level: PropTypes.string.isRequired,
  count: PropTypes.number.isRequired,
  light: PropTypes.bool.isRequired,
};

function Event({ classes, event }) {
  const allUsers = useStore(users);
  const filled = staffOf(event, allUsers).length;
  const cap = event.capacity;
  const duration = formatDuration(event.start, event.end);
  const hasMeta = duration || event.note;
  const interests = interestsOf(event, allUsers);

  const counts = {
    want: interests.filter((i) => i.level === 'want').length,
    can: interests.filter((i) => i.level === 'can').length,
    available: interests.filter((i) => i.level === 'available').length,
    prefer_not: interests.filter((i) => i.level === 'prefer_not').length,
    cannot: interests.filter((i) => i.level === 'cannot').length,
  };
  const hasInterests = Object.values(counts).some((n) => n > 0);

  const hasUnassignedPositive = interests.some(
    (i) =>
      (i.level === 'want' || i.level === 'can') &&
      !event.staffIds.includes(i.user.id),
  );

  const showCapacity = event._showCapacity !== false;
  const light = !!event._myLevel;

  return (
    <div
      className={light ? `${classes.wrap} ${classes.tentative}` : classes.wrap}
    >
      <div className={classes.topRow}>
        {showCapacity && (
          <span className={classes.badge}>
            {filled}/{cap}
          </span>
        )}
        {hasUnassignedPositive && (
          <span
            className={classes.wantDot}
            title='Někdo chce / může vzít tuto směnu'
          />
        )}
        {/* Only the exception is marked; an open-lock icon on every tile was noise */}
        {event.locked && (
          <Lock className={classes.lockIcon} titleAccess='Uzamčeno' />
        )}
        {event._mine && (
          <CheckCircle
            className={classes.mineIcon}
            titleAccess='Jste přiřazeni'
          />
        )}
        <span className={classes.title}>{event.title}</span>
      </div>

      {hasMeta && (
        <div className={classes.meta}>
          {duration && <span className={classes.duration}>{duration}</span>}
          {event.note && <span className={classes.note}>{event.note}</span>}
        </div>
      )}

      {hasInterests && (
        <div className={classes.interestRow}>
          <InterestChip
            classes={classes}
            level='want'
            count={counts.want}
            light={light}
          />
          <InterestChip
            classes={classes}
            level='can'
            count={counts.can}
            light={light}
          />
          <InterestChip
            classes={classes}
            level='available'
            count={counts.available}
            light={light}
          />
          <InterestChip
            classes={classes}
            level='prefer_not'
            count={counts.prefer_not}
            light={light}
          />
          <InterestChip
            classes={classes}
            level='cannot'
            count={counts.cannot}
            light={light}
          />
        </div>
      )}
    </div>
  );
}

Event.propTypes = {
  classes: PropTypes.object.isRequired,
  event: PropTypes.shape({
    staffIds: PropTypes.arrayOf(PropTypes.number).isRequired,
    capacity: PropTypes.number.isRequired,
    start: PropTypes.instanceOf(Date).isRequired,
    end: PropTypes.instanceOf(Date).isRequired,
    title: PropTypes.string,
    note: PropTypes.string,
    locked: PropTypes.bool,
    interests: PropTypes.array.isRequired,
    _showCapacity: PropTypes.bool,
    _mine: PropTypes.bool,
    _myLevel: PropTypes.string,
  }).isRequired,
};

export default withStyles(styles)(Event);
