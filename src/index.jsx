import * as ReactDOM from 'react-dom';
import { createHashHistory } from 'history';
import { Redirect, Route, Router, Switch } from 'react-router-dom';
import { MuiThemeProvider } from '@material-ui/core/styles';
import CssBaseline from '@material-ui/core/CssBaseline';
import './locale';
import theme from './theme';
import { NotifyProvider } from './components/notify/Notify';
import indexRoutes from './routes/index';
import Index from './views/';

const history = createHashHistory();

// One theme provider at the root. Nesting a provider per component made JSS
// generate colliding class names, so theme overrides applied inconsistently.
ReactDOM.render(
  <MuiThemeProvider theme={theme}>
    <CssBaseline />
    <NotifyProvider>
      <Router history={history}>
        <Switch>
          <Route path='/' component={Index} exact />
          <Route path='/login' component={Index} exact />
          {indexRoutes.map((route) => (
            <Route {...route} key={route.path} />
          ))}
          <Redirect to='/login' />
        </Switch>
      </Router>
    </NotifyProvider>
  </MuiThemeProvider>,
  document.querySelector('#root'),
);
