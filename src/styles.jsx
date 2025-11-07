const styles = (theme) => ({
  textField: {
    marginLeft: theme.spacing.unit,
    marginRight: theme.spacing.unit,
  },

  root: {
    flexGrow: 1,
    fontFamily: '"Inter", "Roboto", sans-serif',
  },
  pageRoot: {
    paddingBottom: theme.spacing.unit * 4,
    paddingLeft: theme.spacing.unit * 3,
    paddingRight: theme.spacing.unit * 3,
    [theme.breakpoints.down('xs')]: {
      paddingLeft: theme.spacing.unit,
      paddingRight: theme.spacing.unit,
    },
  },

  /* Centred content column; Navigation's toolbar uses the same width */
  shell: {
    maxWidth: 1320,
    width: '100%',
    margin: '0 auto',
  },

  /* Shared page building blocks: a white panel with a small caps label */
  panel: {
    padding: `${theme.spacing.unit * 2}px ${theme.spacing.unit * 3}px`,
    marginBottom: theme.spacing.unit * 2,
  },
  panelLabel: {
    fontSize: '0.75rem',
    fontWeight: 600,
    letterSpacing: '0.04em',
    textTransform: 'uppercase',
    color: theme.palette.text.secondary,
    marginBottom: theme.spacing.unit,
  },
  statRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: `${theme.spacing.unit * 1.25}px`,
    marginBottom: theme.spacing.unit * 2,
  },
  interestLegend: {
    marginTop: theme.spacing.unit,
    paddingTop: theme.spacing.unit,
    borderTop: `1px solid ${theme.palette.divider}`,
  },
  interestChips: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: `${theme.spacing.unit * 2}px`,
    marginTop: theme.spacing.unit * 0.5,
  },
  legendLabel: {
    display: 'inline-flex',
    alignItems: 'center',
  },
  legendSwatch: {
    width: 12,
    height: 12,
    borderRadius: 3,
    marginRight: theme.spacing.unit * 0.75,
    flexShrink: 0,
  },

  formControl: { padding: theme.spacing.unit * 2 },
});

export default styles;
