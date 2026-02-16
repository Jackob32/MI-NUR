import PropTypes from 'prop-types';
import Typography from '@material-ui/core/Typography';
import { withStyles } from '@material-ui/core/styles';
import { SHIFT_COLORS } from '../../constants/calendar';
import { COLORS } from '../../constants/colors';

const styles = {
  root: { marginTop: 12 },
  label: { display: 'block', marginBottom: 6 },
  swatches: {
    display: 'flex',
    gap: '6px',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  swatch: {
    width: 24,
    height: 24,
    borderRadius: 6,
    cursor: 'pointer',
    boxSizing: 'border-box',
    border: '2.5px solid transparent',
    padding: 0,
  },
  selected: { border: `2.5px solid ${COLORS.ink1}` },
  autoSwatch: {
    background: `linear-gradient(135deg,${COLORS.spectrumStart} 0%,${COLORS.spectrumMid} 50%,${COLORS.spectrumEnd} 100%)`,
  },
};

const swatchClass = (classes, selected) =>
  selected ? `${classes.swatch} ${classes.selected}` : classes.swatch;

// `null` means no custom colour: the tile is coloured by how full it is.
const ShiftColorPicker = ({ classes, value, onChange, label, autoTitle }) => (
  <div className={classes.root}>
    <Typography
      variant='caption'
      color='textSecondary'
      className={classes.label}
    >
      {label}
    </Typography>
    <div className={classes.swatches}>
      {SHIFT_COLORS.map((c) => (
        <button
          type='button'
          key={c}
          onClick={() => onChange(c)}
          className={swatchClass(classes, value === c)}
          style={{ backgroundColor: c }}
          aria-label={`Barva ${c}`}
          aria-pressed={value === c}
        />
      ))}
      <button
        type='button'
        onClick={() => onChange(null)}
        className={`${swatchClass(classes, !value)} ${classes.autoSwatch}`}
        title={autoTitle}
        aria-label={autoTitle}
        aria-pressed={!value}
      />
    </div>
  </div>
);

ShiftColorPicker.propTypes = {
  classes: PropTypes.object.isRequired,
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
  label: PropTypes.string.isRequired,
  autoTitle: PropTypes.string.isRequired,
};

export default withStyles(styles)(ShiftColorPicker);
