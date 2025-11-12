import PropTypes from 'prop-types';
import { withStyles } from '@material-ui/core/styles';
import { COLORS } from '../../constants/colors';

const styles = {
  root: { minWidth: 70 },
  labels: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.72rem',
    marginBottom: 2,
  },
  contracted: { color: COLORS.ink1, fontWeight: 600 },
  scheduled: { color: COLORS.slate, fontSize: '0.65rem' },
  track: {
    height: 4,
    borderRadius: 4,
    background: COLORS.border,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 4,
    transition: 'width 0.3s',
  },
};

function HoursBar({ classes, contracted, scheduled }) {
  const pct =
    contracted > 0
      ? Math.min(100, Math.round((scheduled / contracted) * 100))
      : 0;
  const color =
    pct >= 100 ? COLORS.red : pct >= 75 ? COLORS.amber : COLORS.green;
  return (
    <div className={classes.root}>
      <div className={classes.labels}>
        <span className={classes.contracted}>{contracted} h</span>
        {scheduled > 0 && (
          <span className={classes.scheduled} title='Naplánováno tento týden'>
            {Math.round(scheduled)}h plán.
          </span>
        )}
      </div>
      <div className={classes.track}>
        <div
          className={classes.fill}
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
    </div>
  );
}

HoursBar.propTypes = {
  classes: PropTypes.object.isRequired,
  contracted: PropTypes.number.isRequired,
  scheduled: PropTypes.number.isRequired,
};

export default withStyles(styles)(HoursBar);
