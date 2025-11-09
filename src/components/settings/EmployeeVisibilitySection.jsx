import React from 'react';
import PropTypes from 'prop-types';
import Typography from '@material-ui/core/Typography';
import FormControlLabel from '@material-ui/core/FormControlLabel';
import Switch from '@material-ui/core/Switch';
import { withStyles } from '@material-ui/core/styles';
import SettingsSection from './SettingsSection';

const styles = {
  options: { display: 'flex', flexDirection: 'column', gap: '4px' },
  footnote: { display: 'block', marginTop: 12 },
};

const EmployeeVisibilitySection = ({
  classes,
  showCapacity,
  showAssignees,
  showOnlyAvailable,
  toggleHandler,
}) => (
  <SettingsSection title='Viditelnost směn pro zaměstnance'>
    <div className={classes.options}>
      <FormControlLabel
        control={
          <Switch
            checked={showCapacity}
            onChange={toggleHandler('employeeShowCapacity')}
            color='primary'
          />
        }
        label={
          <span>
            <strong>Zobrazit kapacitu směny</strong>
            {
              ' — zaměstnanci vidí počet obsazených a celkových míst (např. 2/5)'
            }
          </span>
        }
      />

      <FormControlLabel
        control={
          <Switch
            checked={showAssignees}
            onChange={toggleHandler('employeeShowAssignees')}
            color='primary'
          />
        }
        label={
          <span>
            <strong>Zobrazit přiřazené zaměstnance</strong>
            {' — zaměstnanci vidí kdo je již přiřazen na směnu'}
          </span>
        }
      />

      <FormControlLabel
        control={
          <Switch
            checked={showOnlyAvailable}
            onChange={toggleHandler('employeeShowOnlyAvailable')}
            color='primary'
          />
        }
        label={
          <span>
            <strong>Zobrazit pouze dostupné směny</strong>
            {
              ' — zaměstnanci nevidí plně obsazené směny (skryje je z kalendáře)'
            }
          </span>
        }
      />
    </div>

    <Typography
      variant='caption'
      color='textSecondary'
      className={classes.footnote}
    >
      Tato nastavení ovlivňují pouze pohled zaměstnance — vedoucí vždy
      vidí vše.
    </Typography>
  </SettingsSection>
);

EmployeeVisibilitySection.propTypes = {
  classes: PropTypes.object.isRequired,
  showCapacity: PropTypes.bool.isRequired,
  showAssignees: PropTypes.bool.isRequired,
  showOnlyAvailable: PropTypes.bool.isRequired,
  // (key) => change handler that stores the switch state under `key`
  toggleHandler: PropTypes.func.isRequired,
};

export default withStyles(styles)(EmployeeVisibilitySection);
