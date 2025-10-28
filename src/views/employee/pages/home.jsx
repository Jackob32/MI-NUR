import React from 'react';
import PropTypes from 'prop-types';
import Cal from '../../../components/calendar/Calendar';
import StatCard from '../../../components/common/StatCard';
import Paper from '@material-ui/core/Paper';
import Typography from '@material-ui/core/Typography';
import FormGroup from '@material-ui/core/FormGroup';
import FormControlLabel from '@material-ui/core/FormControlLabel';
import Checkbox from '@material-ui/core/Checkbox';
import { withStyles } from '@material-ui/core/styles';
import { events as defaultEvents } from '../../../data';
import styles from '../../../styles';
import { loadEvents } from '../../../storage';
import { withStore } from '../../../store/react.jsx';
import { managerSettings } from '../../../store/settings.js';
import { workload } from '../../../domain/shift';
import { COLORS, STATUS, mix } from '../../../constants/colors';
import { INTEREST_LEVELS } from '../../../domain/interest';

// Prop names are Calendar's: partialshifts = mine, freeshifts = open, fullshifts = booked
const FILTERS = [
  { key: 'partialshifts', label: 'Moje směny', color: STATUS.mine },
  { key: 'freeshifts', label: 'Volné směny', color: STATUS.open },
  { key: 'fullshifts', label: 'Obsazené směny', color: STATUS.booked },
  { key: 'showPast', label: 'Minulé směny', color: COLORS.slate },
];

class Home extends React.Component {
  state = {
    freeshifts: true,
    partialshifts: true,
    fullshifts: false,
    showPast: false,
    events: loadEvents(defaultEvents),
  };

  handleChange = (name) => (event) => {
    this.setState({ [name]: event.target.checked });
  };

  handleEventsChange = (events) => this.setState({ events });

  render() {
    const { classes, settings: mgr } = this.props;
    const { freeshifts, partialshifts, fullshifts, showPast } = this.state;
    const noneSelected = ![freeshifts, partialshifts, fullshifts].some(Boolean);

    const { interestMode } = mgr;

    const { totalShifts, weekHours, monthHours } = workload(
      this.props.user.email,
      this.state.events,
    );

    return (
      <div className={classes.pageRoot}>
        <div className={classes.statRow}>
          <StatCard label='Moje směny' value={totalShifts} color={COLORS.blue} />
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
                        backgroundColor: mix(opt.color, '#FFFFFF', 0.85),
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

        <Cal
          searchEmployee={this.props.user.email}
          freeshifts={freeshifts}
          partialshifts={partialshifts}
          fullshifts={fullshifts}
          showPastShifts={showPast}
          auth='employee'
          interestMode={interestMode}
          employeeShowCapacity={mgr.employeeShowCapacity !== false}
          employeeShowAssignees={mgr.employeeShowAssignees !== false}
          employeeShowOnlyAvailable={mgr.employeeShowOnlyAvailable === true}
          onEventsChange={this.handleEventsChange}
        />
      </div>
    );
  }
}

Home.propTypes = {
  classes: PropTypes.object.isRequired,
  user: PropTypes.shape({ email: PropTypes.string.isRequired }).isRequired,
  settings: PropTypes.object.isRequired,
};

export default withStyles(styles)(
  withStore(managerSettings, 'settings')(Home),
);
