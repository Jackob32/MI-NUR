import React from 'react';
import PropTypes from 'prop-types';
import ManagerCalendar from '../../../components/calendar/ManagerCalendar';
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
import { users } from '../../../store/app.js';
import { employeeOptions } from '../../../store/users.js';

const FILTERS = [
  { key: 'empty', label: 'Neobsazené', color: STATUS.empty },
  { key: 'partial', label: 'Částečně obsazené', color: STATUS.partial },
  { key: 'full', label: 'Plně obsazené', color: STATUS.full },
];

const ALL_EMPLOYEES = { value: null, label: 'Všichni zaměstnanci' };

class Home extends React.Component {
  state = {
    filter: { empty: true, partial: true, full: true },
    employeeFilter: null,
    employeeOption: null,
  };

  handleChange = (name) => (event) => {
    const { checked } = event.target;
    this.setState(({ filter }) => ({ filter: { ...filter, [name]: checked } }));
  };

  handleEmployeeChange = (option) => {
    const id = option && option.value ? option.value.id : null;
    this.setState({
      employeeFilter: id,
      employeeOption: id === null ? null : option,
    });
  };

  render() {
    const { classes } = this.props;
    const { filter, employeeFilter, employeeOption } = this.state;
    const noneSelected = !FILTERS.some((f) => filter[f.key]);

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
                        checked={filter[f.key]}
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
                onChange={this.handleEmployeeChange}
                id='manager-employee-search'
                label='Všichni zaměstnanci'
                options={[ALL_EMPLOYEES, ...employeeOptions(users.get())]}
                value={employeeOption}
              />
            </Grid>
          </Grid>
        </Paper>

        <ManagerCalendar filter={filter} employeeFilter={employeeFilter} />
      </div>
    );
  }
}

Home.propTypes = {
  classes: PropTypes.object.isRequired,
};

export default withStyles(styles)(Home);
