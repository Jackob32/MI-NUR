import React from 'react';
import PropTypes from 'prop-types';
import { withStyles } from '@material-ui/core/styles';
import { setSessionEmail } from '../session';
import Login from '../pages/login';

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
            radial-gradient(rgba(255,255,255,0.035) 1px, transparent 1px),
            radial-gradient(ellipse at 18% 60%, rgba(99,102,241,0.20) 0%, transparent 52%),
            radial-gradient(ellipse at 82% 18%, rgba(5,150,105,0.12) 0%, transparent 48%),
            radial-gradient(ellipse at 65% 82%, rgba(67,56,202,0.12) 0%, transparent 44%),
            linear-gradient(160deg, #0b0b1e 0%, #15102e 45%, #0d1928 100%)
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
