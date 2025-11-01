import React from 'react';
import PropTypes from 'prop-types';
import Cal from '../../../components/calendar/Calendar';
import FormGroup from '@material-ui/core/FormGroup';
import FormControlLabel from '@material-ui/core/FormControlLabel';
import Checkbox from '@material-ui/core/Checkbox';
import Grid from '@material-ui/core/Grid';
import Paper from '@material-ui/core/Paper';
import Typography from '@material-ui/core/Typography';
import { withStyles } from '@material-ui/core/styles';
import styles from '../../../styles';
import Autocomplete from '../../../components/autocomplete/Autocomplete';
import { STATUS } from '../../../constants/colors';
import { withStore } from '../../../store/react.jsx';
import { managerSettings } from '../../../store/settings.js';
import { users } from '../../../store/app.js';
import { employeeOptions } from '../../../store/users.js';

const FILTERS = [
  { key: 'freeshifts', label: 'Neobsazené', color: STATUS.empty },
  { key: 'partialshifts', label: 'Částečně obsazené', color: STATUS.partial },
  { key: 'fullshifts', label: 'Plně obsazené', color: STATUS.full },
];

const ALL_EMPLOYEES = { value: null, label: 'Všichni zaměstnanci' };

class Home extends React.Component {
  state = {
    freeshifts: true,
    partialshifts: true,
    fullshifts: true,
    searchEmployee: '',
    searchEmployeeOption: null,
  };

  handleChange = (name) => (event) => {
    this.setState({ [name]: event.target.checked });
  };

  handleSearchChange = (option) => {
    const email = option && option.value ? option.value.email : '';
    this.setState({
      searchEmployee: email,
      searchEmployeeOption: email ? option : null,
    });
  };

  render() {
    const { classes, settings } = this.props;
    const { interestMode } = settings;
    const noneSelected = !FILTERS.some((f) => this.state[f.key]);

    return (
      <div className={classes.pageRoot}>
        <Paper className={classes.panel} elevation={1}>
          <Grid container spacing={24} alignItems='flex-start'>
            <Grid item xs={12} md={7}>
              <Typography className={classes.panelLabel}>
                Zobrazit směny
              </Typography>
              <FormGroup row>
                {FILTERS.map((f) => (
                  <FormControlLabel
                    key={f.key}
                    control={
                      <Checkbox
                        checked={this.state[f.key]}
                        onChange={this.handleChange(f.key)}
                      />
                    }
                    label={
                      <span className={classes.legendLabel}>
                        <span
                          className={classes.legendSwatch}
                          style={{ backgroundColor: f.color }}
                        />
                        {f.label}
                      </span>
                    }
                  />
                ))}
              </FormGroup>
              {noneSelected && (
                <Typography variant='caption' color='error'>
                  Vyberte alespoň jednu kategorii.
                </Typography>
              )}
            </Grid>

            <Grid item xs={12} md={5}>
              <Typography className={classes.panelLabel}>
                Směny zaměstnance
              </Typography>
              <Autocomplete
                onChange={this.handleSearchChange}
                id='manager-employee-search'
                label='Všichni zaměstnanci'
                options={[ALL_EMPLOYEES, ...employeeOptions(users.get())]}
                value={this.state.searchEmployeeOption}
              />
            </Grid>
          </Grid>
        </Paper>

        <Cal
          freeshifts={this.state.freeshifts}
          partialshifts={this.state.partialshifts}
          fullshifts={this.state.fullshifts}
          searchEmployee={this.state.searchEmployee}
          auth='manager'
          interestMode={interestMode}
        />
      </div>
    );
  }
}

Home.propTypes = {
  classes: PropTypes.object.isRequired,
  settings: PropTypes.object.isRequired,
};

export default withStyles(styles)(
  withStore(managerSettings, 'settings')(Home),
);
