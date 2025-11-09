import React from 'react';
import PropTypes from 'prop-types';
import { withStyles } from '@material-ui/core/styles';
import { setSessionEmail } from '../session';
import Login from '../pages/login';
import { COLORS, alpha } from '../constants/colors';

const styles = {
  root: {
    width: '100%',
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    boxSizing: 'border-box',
    background: `
            radial-gradient(${alpha(COLORS.onColor, 0.035)} 1px, transparent 1px),
            radial-gradient(ellipse at 18% 60%, ${alpha(COLORS.backdropGlow, 0.2)} 0%, transparent 52%),
            radial-gradient(ellipse at 82% 18%, ${alpha(COLORS.green, 0.12)} 0%, transparent 48%),
            radial-gradient(ellipse at 65% 82%, ${alpha(COLORS.backdropGlowDeep, 0.12)} 0%, transparent 44%),
            linear-gradient(160deg, ${COLORS.backdropTop} 0%, ${COLORS.backdropMid} 45%, ${COLORS.backdropBottom} 100%)
        `,
    backgroundSize: '28px 28px, auto, auto, auto, auto',
  },
};

class Index extends React.Component {
  // The login screen doubles as logout: landing here ends the demo session
  componentDidMount() {
    setSessionEmail(null);
  }

  render() {
    const { classes } = this.props;
    return (
      <div className={classes.root}>
        <Login />
      </div>
    );
  }
}

Index.propTypes = { classes: PropTypes.object.isRequired };

export default withStyles(styles)(Index);
