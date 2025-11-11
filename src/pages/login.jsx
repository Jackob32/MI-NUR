import React from 'react';
import PropTypes from 'prop-types';
import { withStyles } from '@material-ui/core/styles';
import IconButton from '@material-ui/core/IconButton';
import Input from '@material-ui/core/Input';
import InputLabel from '@material-ui/core/InputLabel';
import InputAdornment from '@material-ui/core/InputAdornment';
import FormControl from '@material-ui/core/FormControl';
import TextField from '@material-ui/core/TextField';
import Visibility from '@material-ui/icons/Visibility';
import VisibilityOff from '@material-ui/icons/VisibilityOff';
import Button from '@material-ui/core/Button';
import Paper from '@material-ui/core/Paper';
import Typography from '@material-ui/core/Typography';
import EventNote from '@material-ui/icons/EventNote';
import SupervisorAccount from '@material-ui/icons/SupervisorAccount';
import Person from '@material-ui/icons/Person';
import { withRouter } from 'react-router-dom';
import {
  ManagerData,
  EmployeeData,
  findUser,
  homeFor,
  employeeUsers,
} from '../data';
import { setSessionEmail } from '../session';
import { COLORS, alpha } from '../constants/colors';

const styles = (theme) => ({
  card: {
    padding: `${theme.spacing.unit * 5}px ${theme.spacing.unit * 5}px ${theme.spacing.unit * 4}px`,
    borderRadius: 20,
    maxWidth: 420,
    width: '100%',
    boxShadow: `0 32px 64px rgba(0,0,0,0.30), 0 0 0 1px ${alpha(COLORS.onColor, 0.06)}`,
    background: COLORS.surface,
    position: 'relative',
  },
  header: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    marginBottom: theme.spacing.unit * 4,
    textAlign: 'center',
  },
  appIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 16,
    background: COLORS.blue,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.unit * 2.5,
    boxShadow: `0 2px 8px ${alpha(COLORS.blue, 0.3)}`,
  },
  appIcon: { fontSize: '32px', color: COLORS.onColor },
  appTitle: {
    fontWeight: 800,
    color: COLORS.ink1,
    marginBottom: theme.spacing.unit * 0.75,
    letterSpacing: '-0.025em',
    fontSize: '1.65rem',
    lineHeight: 1.15,
  },
  appSubtitle: {
    color: COLORS.slate,
    fontSize: '0.875rem',
    fontWeight: 400,
  },
  demoLabel: {
    display: 'block',
    marginBottom: theme.spacing.unit,
    fontSize: '0.75rem',
    fontWeight: 600,
    color: COLORS.ink3,
    textAlign: 'center',
  },
  demoSection: {
    display: 'flex',
    gap: `${theme.spacing.unit * 1.5}px`,
    marginBottom: theme.spacing.unit * 1.5,
  },
  demoBtn: {
    flex: 1,
    padding: `${theme.spacing.unit * 1.25}px`,
    borderRadius: 12,
    fontWeight: 700,
    fontSize: '0.82rem',
    textTransform: 'none',
    letterSpacing: 0,
    whiteSpace: 'nowrap',
    border: '1.5px solid',
  },
  employeePicker: {
    marginBottom: theme.spacing.unit * 3,
    '& select': { fontSize: '0.85rem', color: COLORS.ink2 },
  },
  demoIcon: {
    fontSize: '18px',
    marginRight: theme.spacing.unit,
  },
  demoBtnManager: {
    borderColor: COLORS.blue,
    color: COLORS.blue,
    background: alpha(COLORS.blue, 0.04),
    '&:hover': {
      background: alpha(COLORS.blue, 0.1),
      borderColor: COLORS.blueDk,
    },
  },
  demoBtnEmployee: {
    borderColor: COLORS.green,
    color: COLORS.green,
    background: alpha(COLORS.green, 0.04),
    '&:hover': {
      background: alpha(COLORS.green, 0.1),
      borderColor: COLORS.greenDk,
    },
  },
  divider: {
    display: 'flex',
    alignItems: 'center',
    gap: `${theme.spacing.unit * 1.5}px`,
    marginBottom: theme.spacing.unit * 2,
    '& hr': {
      flex: 1,
      border: 'none',
      borderTop: `1px solid ${COLORS.border}`,
    },
    '& span': {
      fontSize: '0.75rem',
      color: COLORS.slate,
      fontWeight: 500,
      whiteSpace: 'nowrap',
    },
  },
  submitButton: {
    marginTop: theme.spacing.unit * 4,
    marginBottom: theme.spacing.unit * 2,
    padding: `${theme.spacing.unit * 1.5}px`,
    fontSize: '0.95rem',
    fontWeight: 700,
    background: COLORS.blue,
    boxShadow: 'none',
    '&:hover': {
      background: COLORS.blueDk,
      boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
    },
    '&$disabled': {
      background: COLORS.bg,
      boxShadow: 'none',
      color: COLORS.ink3,
    },
  },
  disabled: {},
  errorText: {
    marginTop: theme.spacing.unit * 1.5,
    fontSize: '0.8rem',
    fontWeight: 500,
    color: COLORS.red,
    padding: `${theme.spacing.unit}px ${theme.spacing.unit * 1.5}px`,
    background: alpha(COLORS.red, 0.06),
    borderRadius: 8,
    borderLeft: `3px solid ${COLORS.red}`,
  },
  demoNote: {
    display: 'block',
    textAlign: 'center',
    color: COLORS.slate,
    fontSize: '0.75rem',
  },
});

class Login extends React.Component {
  state = { username: '', password: '', showPassword: false, submitted: false };

  handleChange = (prop) => (event) => {
    this.setState({ [prop]: event.target.value, submitted: false });
  };

  handleClickShowPassword = () => {
    this.setState((s) => ({ showPassword: !s.showPassword }));
  };

  // Any stored user can sign in (demo: no password check); role picks the view
  signIn = (email) => {
    const user = findUser(email);
    if (!user) return false;
    setSessionEmail(user.email);
    this.props.history.push(homeFor(user));
    return true;
  };

  handleSubmit = (event) => {
    event.preventDefault();
    if (!this.signIn(this.state.username)) this.setState({ submitted: true });
  };

  render() {
    const { classes } = this.props;
    const showError = this.state.submitted && this.state.username;

    return (
      <Paper className={classes.card} elevation={0}>
        <div className={classes.header}>
          <div className={classes.appIconWrap}>
            <EventNote className={classes.appIcon} />
          </div>
          <Typography variant='h4' className={classes.appTitle}>
            Správce Směn
          </Typography>
          <Typography className={classes.appSubtitle}>
            Přihlaste se ke svému účtu
          </Typography>
        </div>

        <span className={classes.demoLabel}>Vyzkoušejte demo jako</span>
        <div className={classes.demoSection}>
          <Button
            onClick={() => this.signIn(ManagerData.login.email)}
            className={`${classes.demoBtn} ${classes.demoBtnManager}`}
            variant='outlined'
          >
            <SupervisorAccount className={classes.demoIcon} />
            Vedoucí
          </Button>
          <Button
            onClick={() => this.signIn(EmployeeData.login.email)}
            className={`${classes.demoBtn} ${classes.demoBtnEmployee}`}
            variant='outlined'
          >
            <Person className={classes.demoIcon} />
            Zaměstnanec
          </Button>
        </div>
        <TextField
          select
          fullWidth
          value=''
          onChange={(e) => this.signIn(e.target.value)}
          SelectProps={{ native: true }}
          className={classes.employeePicker}
          inputProps={{ 'aria-label': 'Přihlásit se jako jiný zaměstnanec' }}
        >
          <option value='' disabled>
            …nebo jako kterýkoli zaměstnanec
          </option>
          {employeeUsers().map((u) => (
            <option key={u.email} value={u.email}>
              {u.firstname} {u.lastname}
            </option>
          ))}
        </TextField>

        <div className={classes.divider}>
          <hr />
          <span>nebo se přihlaste emailem</span>
          <hr />
        </div>

        <form onSubmit={this.handleSubmit} noValidate>
          <TextField
            label='Email'
            id='login-username'
            type='email'
            value={this.state.username}
            onChange={this.handleChange('username')}
            margin='normal'
            fullWidth
            autoComplete='email'
            error={!!showError}
          />

          <FormControl fullWidth margin='normal'>
            <InputLabel htmlFor='login-password'>Heslo</InputLabel>
            <Input
              id='login-password'
              type={this.state.showPassword ? 'text' : 'password'}
              value={this.state.password}
              onChange={this.handleChange('password')}
              autoComplete='current-password'
              endAdornment={
                <InputAdornment position='end'>
                  <IconButton
                    aria-label='Zobrazit nebo skrýt heslo'
                    onClick={this.handleClickShowPassword}
                  >
                    {this.state.showPassword ? (
                      <Visibility />
                    ) : (
                      <VisibilityOff />
                    )}
                  </IconButton>
                </InputAdornment>
              }
            />
          </FormControl>

          {showError && (
            <Typography variant='caption' className={classes.errorText}>
              Uživatel „{this.state.username}“ nebyl nalezen.
            </Typography>
          )}

          <Button
            fullWidth
            type='submit'
            variant='contained'
            color='primary'
            className={classes.submitButton}
            classes={{ disabled: classes.disabled }}
            disabled={!this.state.username}
          >
            Přihlásit se
          </Button>
        </form>

        <Typography className={classes.demoNote}>
          Ukázková aplikace: heslo se neověřuje, data zůstávají jen ve vašem
          prohlížeči.
        </Typography>
      </Paper>
    );
  }
}

Login.propTypes = {
  classes: PropTypes.object.isRequired,
  history: PropTypes.shape({ push: PropTypes.func.isRequired }).isRequired,
};

export default withRouter(withStyles(styles)(Login));
