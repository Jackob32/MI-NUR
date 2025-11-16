import React from 'react';
import PropTypes from 'prop-types';
import { withStyles } from '@material-ui/core/styles';
import { Route, Switch } from 'react-router-dom';
import Navigation from '../../components/navigation/Navigation';
import Settings from '../../components/settings/Settings';
import Home from './pages/home';
import Usermanager from './pages/usermanager';
import styles from '../../styles';
import { ManagerData as Data, currentUser } from '../../data';

class Manager extends React.Component {
  state = { navData: { ...Data, login: currentUser('manager') } };

  handleSubmit = (user) => {
    this.setState((prev) => ({ navData: { ...prev.navData, login: user } }));
  };

  render() {
    const { classes } = this.props;
    const { navData } = this.state;

    return (
      <div className={classes.root}>
        <Navigation data={navData} />
        <main className={classes.shell}>
          <Switch>
            <Route path='/manager' component={Home} exact />
            <Route
              path='/manager/settings'
              render={(props) => (
                <Settings
                  {...props}
                  role='manager'
                  login={navData.login}
                  handleSubmit={this.handleSubmit}
                />
              )}
            />
            <Route path='/manager/usermanager' component={Usermanager} />
          </Switch>
        </main>
      </div>
    );
  }
}

Manager.propTypes = {
  classes: PropTypes.object.isRequired,
};

export default withStyles(styles)(Manager);
