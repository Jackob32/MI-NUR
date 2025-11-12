import React from 'react';
import PropTypes from 'prop-types';
import { withStyles } from '@material-ui/core/styles';
import AppBar from '@material-ui/core/AppBar';
import Tabs from '@material-ui/core/Tabs';
import Tab from '@material-ui/core/Tab';
import Toolbar from '@material-ui/core/Toolbar';
import Typography from '@material-ui/core/Typography';
import Button from '@material-ui/core/Button';
import Avatar from '@material-ui/core/Avatar';
import Tooltip from '@material-ui/core/Tooltip';
import EventNote from '@material-ui/icons/EventNote';
import ExitToApp from '@material-ui/icons/ExitToApp';
import SwapHoriz from '@material-ui/icons/SwapHoriz';
import Menu from '@material-ui/core/Menu';
import MenuItem from '@material-ui/core/MenuItem';
import ListSubheader from '@material-ui/core/ListSubheader';
import { Link, withRouter } from 'react-router-dom';
import { COLORS, alpha } from '../../constants/colors';

const styles = (theme) => ({
  appBar: {
    marginBottom: theme.spacing.unit * 2.5,
  },
  toolbar: {
    maxWidth: 1320,
    width: '100%',
    margin: '0 auto',
    boxSizing: 'border-box',
    paddingLeft: theme.spacing.unit * 3,
    paddingRight: theme.spacing.unit * 3,
    minHeight: 58,
  },
  brand: {
    display: 'flex',
    alignItems: 'center',
    marginRight: theme.spacing.unit * 4,
    flexShrink: 0,
    [theme.breakpoints.down('xs')]: { marginRight: theme.spacing.unit },
  },
  brandIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 8,
    background: alpha(COLORS.onColor, 0.14),
    border: `1px solid ${alpha(COLORS.onColor, 0.18)}`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.unit * 1.25,
    flexShrink: 0,
  },
  brandIcon: {
    fontSize: 17,
    color: COLORS.onColor,
  },
  brandName: {
    fontWeight: 800,
    letterSpacing: '-0.02em',
    whiteSpace: 'nowrap',
    fontSize: '1rem',
    [theme.breakpoints.down('xs')]: { display: 'none' },
  },
  tabs: {
    flexGrow: 1,
    minWidth: 0,
  },
  tab: {
    minWidth: 'auto',
    opacity: 0.7,
    paddingLeft: theme.spacing.unit * 2,
    paddingRight: theme.spacing.unit * 2,
    [theme.breakpoints.up('sm')]: { minWidth: 110 },
  },
  selected: {
    opacity: 1,
  },
  userSection: {
    display: 'flex',
    alignItems: 'center',
    flexShrink: 0,
    marginLeft: theme.spacing.unit * 2,
    gap: `${theme.spacing.unit}px`,
  },
  avatar: {
    width: 34,
    height: 34,
    fontSize: '0.75rem',
    fontWeight: 800,
    background: `linear-gradient(135deg, ${COLORS.greenLt} 0%, ${COLORS.green} 100%)`,
    color: COLORS.onColor,
    boxShadow: `0 0 0 2px ${alpha(COLORS.onColor, 0.2)}`,
    flexShrink: 0,
  },
  userName: {
    whiteSpace: 'nowrap',
    fontSize: '0.84rem',
    fontWeight: 500,
    opacity: 0.88,
    marginLeft: theme.spacing.unit * 0.5,
    marginRight: theme.spacing.unit * 0.5,
    [theme.breakpoints.down('sm')]: { display: 'none' },
  },
  sep: {
    width: 1,
    height: 18,
    background: alpha(COLORS.onColor, 0.2),
    [theme.breakpoints.down('sm')]: { display: 'none' },
  },
  logoutButton: {
    whiteSpace: 'nowrap',
    minWidth: 'auto',
    fontSize: '0.74rem',
    fontWeight: 600,
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
    opacity: 0.75,
    borderRadius: 6,
    '&:hover': { opacity: 1, background: alpha(COLORS.onColor, 0.1) },
    [theme.breakpoints.down('xs')]: {
      padding: theme.spacing.unit * 0.5,
      minWidth: 0,
    },
  },
  logoutLabel: {
    [theme.breakpoints.down('xs')]: { display: 'none' },
  },
  logoutIcon: {
    [theme.breakpoints.up('sm')]: { display: 'none' },
  },
});

// The active tab follows the URL, so reloads and deep links highlight the right tab.
function activeTab(tabs, pathname) {
  const match = tabs.find((tab) => tab.to === pathname);
  return match ? match.value : tabs[0].value;
}

class Navigation extends React.Component {
  state = { switchAnchor: null };

  openSwitch = (event) => this.setState({ switchAnchor: event.currentTarget });

  closeSwitch = () => this.setState({ switchAnchor: null });

  switchTo = (email) => {
    this.closeSwitch();
    this.props.onSwitchUser(email);
  };

  render() {
    const { classes, location } = this.props;
    const { firstname, lastname } = this.props.data.login;
    const initials =
      `${firstname.charAt(0)}${lastname.charAt(0)}`.toUpperCase();

    return (
      <AppBar position='static' className={classes.appBar}>
        <Toolbar className={classes.toolbar}>
          <div className={classes.brand}>
            <div className={classes.brandIconWrap}>
              <EventNote className={classes.brandIcon} />
            </div>
            <Typography
              variant='subtitle1'
              color='inherit'
              className={classes.brandName}
            >
              Správce Směn
            </Typography>
          </div>

          <Tabs
            value={activeTab(this.props.data.tabs, location.pathname)}
            indicatorColor='secondary'
            textColor='inherit'
            variant='scrollable'
            scrollButtons='off'
            className={classes.tabs}
          >
            {this.props.data.tabs.map((tab) => (
              <Tab
                key={tab.value}
                value={tab.value}
                label={tab.label}
                component={Link}
                to={tab.to}
                className={classes.tab}
                classes={{ selected: classes.selected }}
              />
            ))}
          </Tabs>

          <div className={classes.userSection}>
            <Tooltip title={`${firstname} ${lastname}`} placement='bottom'>
              <Avatar className={classes.avatar}>{initials}</Avatar>
            </Tooltip>
            <Typography
              variant='body2'
              color='inherit'
              className={classes.userName}
            >
              {firstname} {lastname}
            </Typography>
            {this.props.switchUsers && (
              <>
                <Tooltip title='Přepnout zaměstnance (demo)' placement='bottom'>
                  <Button
                    color='inherit'
                    size='small'
                    className={classes.logoutButton}
                    onClick={this.openSwitch}
                    aria-label='Přepnout zaměstnance'
                  >
                    <SwapHoriz />
                  </Button>
                </Tooltip>
                <Menu
                  anchorEl={this.state.switchAnchor}
                  open={!!this.state.switchAnchor}
                  onClose={this.closeSwitch}
                >
                  <ListSubheader>Přepnout na zaměstnance</ListSubheader>
                  {this.props.switchUsers.map((u) => (
                    <MenuItem
                      key={u.email}
                      selected={u.email === this.props.data.login.email}
                      onClick={() => this.switchTo(u.email)}
                    >
                      {u.firstname} {u.lastname}
                    </MenuItem>
                  ))}
                </Menu>
              </>
            )}
            <div className={classes.sep} />
            <Tooltip title='Odhlásit se' placement='bottom'>
              <Button
                color='inherit'
                component={Link}
                to={this.props.data.logout}
                className={classes.logoutButton}
                size='small'
              >
                <span className={classes.logoutLabel}>Odhlásit se</span>
                <ExitToApp className={classes.logoutIcon} />
              </Button>
            </Tooltip>
          </div>
        </Toolbar>
      </AppBar>
    );
  }
}

Navigation.propTypes = {
  classes: PropTypes.object.isRequired,
  location: PropTypes.shape({ pathname: PropTypes.string.isRequired })
    .isRequired,
  data: PropTypes.shape({
    tabs: PropTypes.arrayOf(
      PropTypes.shape({
        value: PropTypes.number.isRequired,
        label: PropTypes.string.isRequired,
        to: PropTypes.string.isRequired,
      }),
    ).isRequired,
    login: PropTypes.shape({
      firstname: PropTypes.string.isRequired,
      lastname: PropTypes.string.isRequired,
      email: PropTypes.string.isRequired,
    }).isRequired,
    logout: PropTypes.string.isRequired,
  }).isRequired,
  switchUsers: PropTypes.arrayOf(
    PropTypes.shape({ email: PropTypes.string.isRequired }),
  ),
  onSwitchUser: PropTypes.func,
};

export default withRouter(withStyles(styles)(Navigation));
