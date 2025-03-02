import React from 'react';
import Checkbox from '@material-ui/core/Checkbox';
import FormControlLabel from '@material-ui/core/FormControlLabel';
import Typography from '@material-ui/core/Typography';
import { saveSettings, loadSettings } from '../../../storage';

const SETTINGS_KEY = 'employee_notifications';
const DEFAULTS = {
  notifshift: true,
  notif: true,
  notifmail: true,
  notifcancelshift: true,
};

const NOTIF_OPTIONS = [
  { key: 'notifshift', label: 'Notifikace o vypsání nových směn' },
  { key: 'notif', label: 'Chci dostávat notifikace' },
  { key: 'notifmail', label: 'Posílat na email' },
  { key: 'notifcancelshift', label: 'Notifikace o zrušení směny' },
];

class Settings extends React.Component {
  constructor(props) {
    super(props);
    /* ── Load notification prefs from localStorage (#3) ── */
    this.state = loadSettings(SETTINGS_KEY, DEFAULTS);
  }

  handleChange = (name) => (event) => {
    const val = event.target.checked;
    this.setState({ [name]: val }, () =>
      saveSettings(SETTINGS_KEY, this.state),
    );
  };

  render() {
    return (
      <div>
        {NOTIF_OPTIONS.map((opt) => (
          <div key={opt.key}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={!!this.state[opt.key]}
                  onChange={this.handleChange(opt.key)}
                  color='primary'
                />
              }
              label={opt.label}
            />
          </div>
        ))}
        <Typography variant='caption' color='textSecondary'>
          Nastavení se ukládá automaticky v prohlížeči.
        </Typography>
      </div>
    );
  }
}

export default Settings;
