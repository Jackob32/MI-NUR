import PropTypes from 'prop-types';
import { withStyles } from '@material-ui/core/styles';
import { COLORS, alpha } from '../../constants/colors';

const styles = {
  badge: {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '2px 8px',
    borderRadius: 999,
    fontSize: '0.7rem',
    fontWeight: 600,
    letterSpacing: '0.01em',
    whiteSpace: 'nowrap',
  },
  manager: {
    background: alpha(COLORS.blue, 0.08),
    color: COLORS.blue,
    border: `1px solid ${alpha(COLORS.blue, 0.2)}`,
  },
  employee: {
    background: alpha(COLORS.green, 0.08),
    color: COLORS.green,
    border: `1px solid ${alpha(COLORS.green, 0.2)}`,
  },
};

function RoleBadge({ classes, role }) {
  const isManager = role === 'manager';
  return (
    <span
      className={`${classes.badge} ${isManager ? classes.manager : classes.employee}`}
    >
      {isManager ? 'Vedoucí' : 'Zaměstnanec'}
    </span>
  );
}

RoleBadge.propTypes = {
  classes: PropTypes.object.isRequired,
  role: PropTypes.string.isRequired,
};

export default withStyles(styles)(RoleBadge);
