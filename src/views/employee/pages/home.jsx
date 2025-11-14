import React from 'react';
import PropTypes from 'prop-types';
import EmployeeCalendar from '../../../components/calendar/EmployeeCalendar';
import StatCard from '../../../components/common/StatCard';
import Paper from '@material-ui/core/Paper';
import Typography from '@material-ui/core/Typography';
import FormGroup from '@material-ui/core/FormGroup';
import FormControlLabel from '@material-ui/core/FormControlLabel';
import Checkbox from '@material-ui/core/Checkbox';
import { withStyles } from '@material-ui/core/styles';
import styles from '../../../styles';
import { withStore } from '../../../store/react.jsx';
import { managerSettings } from '../../../store/settings.js';
import { shifts } from '../../../store/app.js';
import { findUser } from '../../../data';
import { workload } from '../../../domain/shift';
import { COLORS, STATUS, mix } from '../../../constants/colors';
import { INTEREST_LEVELS } from '../../../domain/interest';

const FILTERS = [
  { key: 'mine', label: 'Moje směny', color: STATUS.mine },
  { key: 'open', label: 'Volné směny', color: STATUS.open },
  { key: 'booked', label: 'Obsazené směny', color: STATUS.booked },
  { key: 'past', label: 'Minulé směny', color: COLORS.slate },
];

class Home extends React.Component {
  state = {
    filter: { mine: true, open: true, booked: false, past: false },
  };

  handleChange = (name) => (event) => {
    const { checked } = event.target;
    this.setState(({ filter }) => ({ filter: { ...filter, [name]: checked } }));
  };

  render() {
    const { classes, settings } = this.props;
    const { filter } = this.state;
    // past only narrows the other groups, so it cannot stand alone
    const noneSelected = ![filter.mine, filter.open, filter.booked].some(
      Boolean,
    );

    const { interestMode } = settings;

    // the session holds an email; shifts hold user ids
    const me = findUser(this.props.user.email);
    const { totalShifts, weekHours, monthHours } = me
      ? workload(me.id, this.props.shifts)
      : { totalShifts: 0, weekHours: 0, monthHours: 0 };

    return (
      <div className={classes.pageRoot}>
        <div className={classes.statRow}>
          <StatCard
            label='Moje směny'
            value={totalShifts}
            color={COLORS.blue}
          />
          <StatCard
            label='Hodiny tento týden'
            value={`${weekHours} h`}
            color={COLORS.green}
          />
          <StatCard
            label='Hodiny tento měsíc'
            value={`${monthHours} h`}
            color={COLORS.amber}
          />
        </div>

        <Paper className={classes.panel} elevation={1}>
          <Typography className={classes.panelLabel}>Zobrazit směny</Typography>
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

          {interestMode && (
            <div className={classes.interestLegend}>
              <Typography variant='caption' color='textSecondary'>
                Režim zájmu: klikněte na směnu a vyberte, jak moc ji chcete.
                Vedoucí pak směny přiřadí. Plná dlaždice s ✓ znamená, že na
                směně jste; světlá dlaždice je jen váš vyjádřený zájem:
              </Typography>
              <div className={classes.interestChips}>
                <span className={classes.legendLabel}>
                  <span
                    className={classes.legendSwatch}
                    style={{ backgroundColor: STATUS.mine }}
                  />
                  <Typography variant='caption'>✓ Přiřazeno</Typography>
                </span>
                {INTEREST_LEVELS.map((opt) => (
                  <span key={opt.id} className={classes.legendLabel}>
                    <span
                      className={classes.legendSwatch}
                      style={{
                        backgroundColor: mix(opt.color, COLORS.surface, 0.85),
                        borderLeft: `3px solid ${opt.color}`,
                      }}
                    />
                    <Typography variant='caption'>{opt.label}</Typography>
                  </span>
                ))}
              </div>
            </div>
          )}
        </Paper>

        <EmployeeCalendar filter={filter} currentUserId={me?.id} />
      </div>
    );
  }
}

Home.propTypes = {
  classes: PropTypes.object.isRequired,
  user: PropTypes.shape({ email: PropTypes.string.isRequired }).isRequired,
  settings: PropTypes.object.isRequired,
  shifts: PropTypes.array.isRequired,
};

export default withStyles(styles)(
  withStore(managerSettings, 'settings')(withStore(shifts, 'shifts')(Home)),
);
