import React from 'react';
import PropTypes from 'prop-types';
import Typography from '@material-ui/core/Typography';
import { SHIFT_COLORS } from '../../constants/calendar';
import { COLORS } from '../../constants/colors';

const swatchStyle = (selected) => ({
  width: 24,
  height: 24,
  borderRadius: 6,
  cursor: 'pointer',
  boxSizing: 'border-box',
  border: selected ? `2.5px solid ${COLORS.ink1}` : '2.5px solid transparent',
});

// `null` means no custom colour: the tile is coloured by how full it is.
const ShiftColorPicker = ({ value, onChange, label, autoTitle }) => (
  <div style={{ marginTop: 12 }}>
    <Typography
      variant='caption'
      color='textSecondary'
      style={{ display: 'block', marginBottom: 6 }}
    >
      {label}
    </Typography>
    <div
      style={{
        display: 'flex',
        gap: 6,
        flexWrap: 'wrap',
        alignItems: 'center',
      }}
    >
      {SHIFT_COLORS.map((c) => (
        <div
          key={c}
          onClick={() => onChange(c)}
          style={{ ...swatchStyle(value === c), backgroundColor: c }}
        />
      ))}
      <div
        onClick={() => onChange(null)}
        style={{
          ...swatchStyle(!value),
          background: 'linear-gradient(135deg,#f00 0%,#0f0 50%,#00f 100%)',
        }}
        title={autoTitle}
      />
    </div>
  </div>
);

ShiftColorPicker.propTypes = {
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
  label: PropTypes.string.isRequired,
  autoTitle: PropTypes.string.isRequired,
};

export default ShiftColorPicker;
