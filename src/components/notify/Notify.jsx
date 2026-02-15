import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { withStyles } from '@material-ui/core/styles';
import Snackbar from '@material-ui/core/Snackbar';
import SnackbarContent from '@material-ui/core/SnackbarContent';
import IconButton from '@material-ui/core/IconButton';
import Button from '@material-ui/core/Button';
import CheckCircleIcon from '@material-ui/icons/CheckCircle';
import ErrorIcon from '@material-ui/icons/Error';
import CloseIcon from '@material-ui/icons/Close';
import { COLORS } from '../../constants/colors';

const DURATION = { success: 3000, undo: 6000, error: 4000 };
const ICONS = { success: CheckCircleIcon, error: ErrorIcon };

const contentStyles = (theme) => ({
  success: { backgroundColor: COLORS.green },
  error: { backgroundColor: theme.palette.error.dark },
  icon: { fontSize: 20 },
  iconVariant: { opacity: 0.9, marginRight: theme.spacing.unit },
  message: { display: 'flex', alignItems: 'center' },
});

const VariantContent = withStyles(contentStyles)(({
  classes,
  variant,
  message,
  onClose,
}) => {
  const Icon = ICONS[variant];
  return (
    <SnackbarContent
      className={classes[variant]}
      aria-describedby='client-snackbar'
      message={
        <span id='client-snackbar' className={classes.message}>
          <Icon className={classNames(classes.icon, classes.iconVariant)} />
          {message}
        </span>
      }
      action={[
        <IconButton
          key='close'
          aria-label='Close'
          color='inherit'
          onClick={onClose}
        >
          <CloseIcon className={classes.icon} />
        </IconButton>,
      ]}
    />
  );
});

const NotifyContext = React.createContext(null);

export const useNotify = () => {
  const notify = React.useContext(NotifyContext);
  if (!notify) throw new Error('useNotify needs a NotifyProvider');
  return notify;
};

export const withNotify = (Component) => {
  const WithNotify = (props) => <Component {...props} notify={useNotify()} />;
  WithNotify.displayName = `WithNotify(${
    Component.displayName || Component.name || 'Component'
  })`;
  return WithNotify;
};

// A single slot: a new notification replaces the visible one, so a pending
// undo is dropped rather than deferred.
export class NotifyProvider extends React.Component {
  state = { current: null, open: false };

  // Content stays in state while closing so the message survives the exit
  // transition; `seq` remounts the Snackbar to restart its auto-hide timer.
  seq = 0;

  // Instance field, not state: it is read and cleared synchronously, so
  // repeated clicks before React flushes still restore at most once.
  pendingRestore = null;

  show = (kind, message, restore = null) => {
    this.seq += 1;
    this.pendingRestore = restore;
    this.setState({ current: { kind, message, seq: this.seq }, open: true });
  };

  notify = {
    success: (message) => this.show('success', message),
    error: (message) => this.show('error', message),
    undo: (message, restore) => this.show('undo', message, restore),
  };

  // A click elsewhere must not dismiss the toast, or its undo is lost
  close = (event, reason) => {
    if (reason !== 'clickaway') this.setState({ open: false });
  };

  handleUndo = () => {
    const restore = this.pendingRestore;
    this.pendingRestore = null;
    this.setState({ open: false });
    if (restore) restore();
  };

  render() {
    const { current, open } = this.state;
    return (
      <NotifyContext.Provider value={this.notify}>
        {this.props.children}
        {current && (
          <Snackbar
            key={current.seq}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
            open={open}
            autoHideDuration={DURATION[current.kind]}
            onClose={this.close}
          >
            {current.kind === 'undo' ? (
              <SnackbarContent
                message={current.message}
                action={
                  <Button
                    color='secondary'
                    size='small'
                    onClick={this.handleUndo}
                  >
                    Vrátit zpět
                  </Button>
                }
              />
            ) : (
              <VariantContent
                variant={current.kind}
                message={current.message}
                onClose={this.close}
              />
            )}
          </Snackbar>
        )}
      </NotifyContext.Provider>
    );
  }
}

NotifyProvider.propTypes = { children: PropTypes.node };
