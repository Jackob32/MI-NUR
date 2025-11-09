import React from 'react';
import PropTypes from 'prop-types';
import { withStyles } from '@material-ui/core/styles';
import { COLORS } from '../../constants/colors';

const styles = {
    root: {
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        padding: '6px 18px', borderRadius: 8,
        background: COLORS.surface, border: `1px solid ${COLORS.border}`,
    },
    value: { fontSize: '1.2rem', fontWeight: 700, lineHeight: 1.2 },
    label: { fontSize: '0.65rem', color: COLORS.ink3, fontWeight: 500, marginTop: 2 },
};

function StatCard({ classes, label, value, color, minWidth }) {
    return (
        <div className={classes.root} style={{ minWidth: minWidth || 110 }}>
            <span className={classes.value} style={{ color }}>
                {value}
            </span>
            <span className={classes.label}>
                {label}
            </span>
        </div>
    );
}

StatCard.propTypes = {
    classes:  PropTypes.object.isRequired,
    label:    PropTypes.string.isRequired,
    value:    PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    color:    PropTypes.string,
    minWidth: PropTypes.number,
};

StatCard.defaultProps = {
    color:    COLORS.blue,
    minWidth: 110,
};

export default withStyles(styles)(StatCard);
