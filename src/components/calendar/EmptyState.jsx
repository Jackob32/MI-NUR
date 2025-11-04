import React from 'react';
import PropTypes from 'prop-types';
import Typography from '@material-ui/core/Typography';
import { COLORS } from '../../constants/colors';

const EmptyState = ({ children }) => (
  <div
    style={{
      textAlign: 'center',
      padding: '10px 16px',
      marginBottom: 8,
      background: COLORS.subtle,
      border: `1px dashed ${COLORS.borderStrong}`,
      borderRadius: 10,
    }}
  >
    <Typography variant='body2' color='textSecondary'>
      {children}
    </Typography>
  </div>
);

EmptyState.propTypes = {
  children: PropTypes.node.isRequired,
};

export default EmptyState;
