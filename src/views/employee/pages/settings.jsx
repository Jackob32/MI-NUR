import React from 'react';
import Checkbox from '@material-ui/core/Checkbox';
import FormControlLabel from '@material-ui/core/FormControlLabel';
import Typography from '@material-ui/core/Typography';
import { notificationSettings } from '../../../store/settings.js';
import { useStore } from '../../../store/react.jsx';

const NOTIF_OPTIONS = [
  { key: 'notifshift', label: 'Notifikace o vypsání nových směn' },
  { key: 'notif', label: 'Chci dostávat notifikace' },
  { key: 'notifmail', label: 'Posílat na email' },
  { key: 'notifcancelshift', label: 'Notifikace o zrušení směny' },
];

const Settings = () => {
  const prefs = useStore(notificationSettings);

  const handleChange = (name) => (event) => {
    const val = event.target.checked;
    notificationSettings.set((current) => ({ ...current, [name]: val }));
  };

  return (
    <div>
      {NOTIF_OPTIONS.map((opt) => (
        <div key={opt.key}>
          <FormControlLabel
            control={
              <Checkbox
                checked={!!prefs[opt.key]}
                onChange={handleChange(opt.key)}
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
};

export default Settings;
