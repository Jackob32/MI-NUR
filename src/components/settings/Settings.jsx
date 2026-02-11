import React from 'react';
import PropTypes from 'prop-types';
import Button from '@material-ui/core/Button';
import Grid from '@material-ui/core/Grid';
import TextField from '@material-ui/core/TextField';
import Typography from '@material-ui/core/Typography';
import FormControl from '@material-ui/core/FormControl';
import { withStyles } from '@material-ui/core/styles';
import styles from '../../styles';
import NotificationSettings from '../../views/employee/pages/settings';
import SettingsSection from './SettingsSection';
import InterestModeSection from './InterestModeSection';
import EmployeeVisibilitySection from './EmployeeVisibilitySection';
import { managerSettings } from '../../store/settings.js';
import { withStore } from '../../store/react.jsx';

const settingsStyles = (theme) => ({
  ...styles(theme),
  profileForm: { maxWidth: 480 },
  profileActions: { marginTop: 8 },
  savedNote: { display: 'inline', marginLeft: 12 },
});

class Settings extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      profile: this.props.login,
      saved: false,
    };
  }

  handleDialogChange = (prop) => (event) => {
    const val = event.target.value;
    this.setState((prevState) => ({
      profile: { ...prevState.profile, [prop]: val },
      saved: false,
    }));
  };

  // The email is the demo sign-in, so the form edits names only
  handleSubmit = () => {
    const { firstname, lastname } = this.state.profile;
    this.props.handleSubmit({
      firstname: firstname.trim(),
      lastname: lastname.trim(),
    });
    this.setState({ saved: true });
  };

  handleManagerToggle = (key) => (event) => {
    const val = event.target.checked;
    managerSettings.set((current) => ({ ...current, [key]: val }));
  };

  render() {
    const { classes, settings } = this.props;
    const { profile } = this.state;
    const canSave = profile.firstname.trim() && profile.lastname.trim();

    return (
      <div className={classes.pageRoot}>
        {this.props.role === 'employee' && (
          <SettingsSection title='Nastavení notifikací'>
            <NotificationSettings />
          </SettingsSection>
        )}

        {this.props.role === 'manager' && (
          <InterestModeSection
            interestMode={settings.interestMode}
            toggleHandler={this.handleManagerToggle}
          />
        )}

        {this.props.role === 'manager' && (
          <EmployeeVisibilitySection
            showCapacity={settings.employeeShowCapacity !== false}
            showAssignees={settings.employeeShowAssignees !== false}
            showOnlyAvailable={settings.employeeShowOnlyAvailable === true}
            toggleHandler={this.handleManagerToggle}
          />
        )}

        <SettingsSection title='Nastavení profilu' last>
          <Grid
            container
            direction='column'
            spacing={8}
            className={classes.profileForm}
          >
            <Grid item>
              <FormControl variant='outlined' fullWidth>
                <TextField
                  label='Jméno'
                  className={classes.textField}
                  margin='normal'
                  value={profile.firstname}
                  onChange={this.handleDialogChange('firstname')}
                  fullWidth
                />
              </FormControl>
            </Grid>
            <Grid item>
              <FormControl variant='outlined' fullWidth>
                <TextField
                  label='Příjmení'
                  className={classes.textField}
                  margin='normal'
                  value={profile.lastname}
                  onChange={this.handleDialogChange('lastname')}
                  fullWidth
                />
              </FormControl>
            </Grid>
            <Grid item>
              <FormControl variant='outlined' fullWidth>
                <TextField
                  label='Email'
                  className={classes.textField}
                  margin='normal'
                  value={profile.email}
                  helperText='Email slouží k přihlášení a nelze ho změnit.'
                  type='email'
                  disabled
                  fullWidth
                />
              </FormControl>
            </Grid>
            <Grid item className={classes.profileActions}>
              <Button
                onClick={this.handleSubmit}
                disabled={!canSave}
                variant='contained'
                color='primary'
              >
                Uložit změny
              </Button>
              {this.state.saved && (
                <Typography
                  component='span'
                  variant='body2'
                  color='textSecondary'
                  className={classes.savedNote}
                >
                  Uloženo ✓
                </Typography>
              )}
            </Grid>
          </Grid>
        </SettingsSection>
      </div>
    );
  }
}

Settings.propTypes = {
  classes: PropTypes.object.isRequired,
  login: PropTypes.object.isRequired,
  handleSubmit: PropTypes.func.isRequired,
  role: PropTypes.oneOf(['manager', 'employee']).isRequired,
  settings: PropTypes.object.isRequired,
};

export default withStyles(settingsStyles)(
  withStore(managerSettings, 'settings')(Settings),
);
