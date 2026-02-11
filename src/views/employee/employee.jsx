import React from 'react';
import PropTypes from 'prop-types';
import { withStyles } from '@material-ui/core/styles';
import { Redirect, Route, Switch } from 'react-router-dom';
import Navigation from '../../components/navigation/Navigation';
import Settings from '../../components/settings/Settings';
import Home from './pages/home';
import styles from '../../styles';
import {
  EmployeeData as Data,
  currentUser,
  findUser,
  employeeUsers,
} from '../../data';
import { setSessionEmail } from '../../session';
import { users } from '../../store/app.js';

class Employee extends React.Component {
  state = { navData: { ...Data, login: currentUser('employee') } };

  // Demo helper: act as another employee without going through login
  handleSwitchUser = (email) => {
    const user = findUser(email);
    if (!user) return;
    setSessionEmail(user.email);
    this.setState((prev) => ({ navData: { ...prev.navData, login: user } }));
  };

  // Employees are stored users, so a profile edit is saved like any other
  handleSubmit = (profile) => {
    const user = { ...this.state.navData.login, ...profile };
    users.upsert(user);
    this.setState((prev) => ({ navData: { ...prev.navData, login: user } }));
  };

  render() {
    const { classes } = this.props;
    const { navData } = this.state;
    if (!navData.login) return <Redirect to='/login' />;

    return (
      <div className={classes.root}>
        <Navigation
          data={navData}
          switchUsers={employeeUsers()}
          onSwitchUser={this.handleSwitchUser}
        />
        <main className={classes.shell}>
          <Switch>
            <Route
              path='/employee'
              exact
              render={(props) => (
                // key: a fresh calendar and stats for each user
                <Home
                  {...props}
                  key={navData.login.email}
                  user={navData.login}
                />
              )}
            />
            <Route
              path='/employee/settings'
              render={(props) => (
                // key: the ⇄ switch must not leave the previous user's form
                <Settings
                  {...props}
                  key={navData.login.id}
                  role='employee'
                  login={navData.login}
                  handleSubmit={this.handleSubmit}
                />
              )}
            />
            <Redirect to='/employee' />
          </Switch>
        </main>
      </div>
    );
  }
}

Employee.propTypes = {
  classes: PropTypes.object.isRequired,
};

export default withStyles(styles)(Employee);
