import React from 'react';
import PropTypes from 'prop-types';
import Paper from '@material-ui/core/Paper';
import Typography from '@material-ui/core/Typography';
import Divider from '@material-ui/core/Divider';
import { withStyles } from '@material-ui/core/styles';

const styles = {
  paper: { padding: '16px 24px' },
  spaced: { marginBottom: 24 },
  divider: { marginBottom: 16 },
};

const SettingsSection = ({ classes, title, last, children }) => (
  <Paper
    className={last ? classes.paper : `${classes.paper} ${classes.spaced}`}
    elevation={1}
  >
    <Typography variant='h6' gutterBottom>
      {title}
    </Typography>
    <Divider className={classes.divider} />
    {children}
  </Paper>
);

SettingsSection.propTypes = {
  classes: PropTypes.object.isRequired,
  title: PropTypes.string.isRequired,
  last: PropTypes.bool,
  children: PropTypes.node.isRequired,
};

export default withStyles(styles)(SettingsSection);
