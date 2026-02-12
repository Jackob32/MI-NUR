import React from 'react';
import PropTypes from 'prop-types';
import { withStyles } from '@material-ui/core/styles';
import Usertable from '../../../components/usertable/Usertable';
import StatCard from '../../../components/common/StatCard';
import { COLORS } from '../../../constants/colors';
import styles from '../../../styles';
import Button from '@material-ui/core/Button';
import Dialog from '@material-ui/core/Dialog';
import DialogTitle from '@material-ui/core/DialogTitle';
import DialogContent from '@material-ui/core/DialogContent';
import DialogContentText from '@material-ui/core/DialogContentText';
import DialogActions from '@material-ui/core/DialogActions';
import Grid from '@material-ui/core/Grid';
import FormControl from '@material-ui/core/FormControl';
import InputLabel from '@material-ui/core/InputLabel';
import FormHelperText from '@material-ui/core/FormHelperText';
import Input from '@material-ui/core/Input';
import Select from '@material-ui/core/Select';
import Typography from '@material-ui/core/Typography';
import TextField from '@material-ui/core/TextField';
import PersonAdd from '@material-ui/icons/PersonAdd';
import Search from '@material-ui/icons/Search';
import InputAdornment from '@material-ui/core/InputAdornment';
import {
  scheduledHours,
  isoWeekRange,
  nextUserId,
} from '../../../domain/shift';
import { shifts, users } from '../../../store/app.js';
import { withStore } from '../../../store/react.jsx';
import { emailTaken } from '../../../data';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** @returns {string | null} why the draft can't be saved */
function emailError(draft) {
  const email = draft.email.trim();
  if (!email) return null; // an empty field just keeps Save disabled
  if (!EMAIL.test(email)) return 'Neplatný email.';
  if (emailTaken(email, draft.id))
    return 'Tento email už používá jiný uživatel.';
  return null;
}
import { withNotify } from '../../../components/notify/Notify';

const usermanagerStyles = (theme) => ({
  ...styles(theme),
  stats: {
    display: 'flex',
    gap: '12px',
    marginBottom: 16,
    flexWrap: 'wrap',
  },
  toolbar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: '12px',
    flexWrap: 'wrap',
  },
  search: { minWidth: 240 },
  newUserButton: { minWidth: 160 },
  searchIcon: { fontSize: 18, color: COLORS.slate },
  addIcon: { marginRight: 8, fontSize: 18 },
});

class Usermanager extends React.Component {
  constructor(props) {
    super(props);
    // this week only, so it compares with the weekly contract
    const weekHours = scheduledHours(shifts.get(), isoWeekRange());

    this.state = {
      scheduledHours: weekHours,
      search: '',
      isEditModalOpen: false,
      isConfirmDeleteOpen: false,
      pendingDeleteId: null,
      userDraft: {
        firstname: '',
        lastname: '',
        weeklyHours: 0,
        email: '',
        role: 'employee',
      },
    };
  }

  openEditor = () => this.setState({ isEditModalOpen: true });
  handleClose = () => this.setState({ isEditModalOpen: false });

  handleSubmit = () => {
    const draft = this.state.userDraft;
    const user = {
      ...draft,
      firstname: draft.firstname.trim(),
      lastname: draft.lastname.trim(),
      email: draft.email.trim(),
      weeklyHours: Math.max(0, Number(draft.weeklyHours) || 0),
    };
    users.upsert(user);
    this.handleClose();
  };

  handleDelete = (id) => {
    this.setState({ isConfirmDeleteOpen: true, pendingDeleteId: id });
  };

  confirmDelete = () => {
    const id = this.state.pendingDeleteId;
    const removed = this.props.users.find((item) => item.id === id);
    if (!removed) return;
    const { restore } = users.remove(id);
    this.setState({ isConfirmDeleteOpen: false, pendingDeleteId: null });
    this.props.notify.undo(
      `Uživatel „${removed.firstname} ${removed.lastname}“ byl smazán`,
      restore,
    );
  };

  handleEdit = (id) => {
    const index = this.props.users.findIndex((item) => item.id === id);
    this.setState({ userDraft: { ...this.props.users[index] } });
    this.openEditor();
  };

  handleDialogChange = (prop) => (event) => {
    const val = event.target.value;
    this.setState((prevState) => ({
      userDraft: { ...prevState.userDraft, [prop]: val },
    }));
  };

  handleNewUser = () => {
    this.setState({
      userDraft: {
        id: nextUserId(this.props.users, shifts.get()),
        firstname: '',
        lastname: '',
        weeklyHours: 0,
        email: '',
        role: 'employee',
      },
    });
    this.openEditor();
  };

  render() {
    const { classes } = this.props;
    const { userDraft, search, scheduledHours } = this.state;
    const isNew = this.props.users.findIndex((r) => r.id === userDraft.id) < 0;
    const draftEmailError = emailError(userDraft);
    const canSave =
      userDraft.firstname.trim() &&
      userDraft.lastname.trim() &&
      userDraft.email.trim() &&
      !draftEmailError;

    const filteredRows = search
      ? this.props.users.filter((r) =>
          (r.firstname + ' ' + r.lastname + ' ' + r.email)
            .toLowerCase()
            .includes(search.toLowerCase()),
        )
      : this.props.users;

    const totalContracted = this.props.users.reduce(
      (s, r) => s + (Number(r.weeklyHours) || 0),
      0,
    );
    const totalScheduled = this.props.users.reduce(
      (s, r) => s + (scheduledHours[r.id] || 0),
      0,
    );

    return (
      <div className={classes.pageRoot}>
        <div className={classes.stats}>
          <StatCard
            label='Zaměstnanců'
            value={this.props.users.length}
            color={COLORS.blue}
            minWidth={120}
          />
          <StatCard
            label='Smluvní h/týden'
            value={`${totalContracted} h`}
            color={COLORS.green}
            minWidth={120}
          />
          <StatCard
            label='Naplánováno tento týden'
            value={`${Math.round(totalScheduled)} h`}
            color={COLORS.amber}
            minWidth={120}
          />
        </div>

        <div className={classes.toolbar}>
          <Typography variant='h6' color='textSecondary'>
            Správa zaměstnanců
          </Typography>

          <TextField
            placeholder='Hledat jméno nebo email…'
            value={search}
            onChange={(e) => this.setState({ search: e.target.value })}
            InputProps={{
              startAdornment: (
                <InputAdornment position='start'>
                  <Search className={classes.searchIcon} />
                </InputAdornment>
              ),
            }}
            className={classes.search}
            margin='none'
            variant='outlined'
            inputProps={{ style: { padding: '8px 12px' } }}
          />

          <Button
            variant='contained'
            color='primary'
            onClick={this.handleNewUser}
            className={classes.newUserButton}
          >
            <PersonAdd className={classes.addIcon} />
            Nový uživatel
          </Button>
        </div>

        <Usertable
          data={filteredRows}
          scheduledHours={scheduledHours}
          onDelete={this.handleDelete}
          onEdit={this.handleEdit}
        />

        <Dialog
          open={this.state.isEditModalOpen}
          onClose={this.handleClose}
          aria-labelledby='user-dialog-title'
          maxWidth='xs'
          fullWidth
        >
          <DialogTitle id='user-dialog-title'>
            {isNew ? 'Nový uživatel' : 'Upravit uživatele'}
          </DialogTitle>
          <DialogContent>
            <Grid container spacing={8}>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth className={classes.formControl}>
                  <InputLabel htmlFor='edit-firstname'>Jméno</InputLabel>
                  <Input
                    id='edit-firstname'
                    type='text'
                    value={userDraft.firstname}
                    onChange={this.handleDialogChange('firstname')}
                    autoFocus
                  />
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth className={classes.formControl}>
                  <InputLabel htmlFor='edit-lastname'>Příjmení</InputLabel>
                  <Input
                    id='edit-lastname'
                    type='text'
                    value={userDraft.lastname}
                    onChange={this.handleDialogChange('lastname')}
                  />
                </FormControl>
              </Grid>
              <Grid item xs={12}>
                <FormControl
                  fullWidth
                  className={classes.formControl}
                  error={Boolean(draftEmailError)}
                >
                  <InputLabel htmlFor='edit-email'>Email</InputLabel>
                  <Input
                    id='edit-email'
                    type='email'
                    value={userDraft.email}
                    onChange={this.handleDialogChange('email')}
                    aria-describedby='edit-email-error'
                  />
                  {draftEmailError && (
                    <FormHelperText id='edit-email-error'>
                      {draftEmailError}
                    </FormHelperText>
                  )}
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth className={classes.formControl}>
                  <InputLabel htmlFor='edit-role'>Role</InputLabel>
                  <Select
                    native
                    inputProps={{ id: 'edit-role' }}
                    value={userDraft.role || 'employee'}
                    onChange={this.handleDialogChange('role')}
                  >
                    <option value='employee'>Zaměstnanec</option>
                    <option value='manager'>Vedoucí</option>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth className={classes.formControl}>
                  <InputLabel htmlFor='edit-weekly-hours'>
                    Úvazek (h/týden)
                  </InputLabel>
                  <Input
                    id='edit-weekly-hours'
                    type='number'
                    inputProps={{ min: 0 }}
                    value={userDraft.weeklyHours}
                    onChange={this.handleDialogChange('weeklyHours')}
                  />
                </FormControl>
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={this.handleClose}>Zrušit</Button>
            <Button
              variant='contained'
              color='primary'
              onClick={this.handleSubmit}
              disabled={!canSave}
            >
              {isNew ? 'Vytvořit' : 'Uložit'}
            </Button>
          </DialogActions>
        </Dialog>

        <Dialog
          open={this.state.isConfirmDeleteOpen}
          onClose={() => this.setState({ isConfirmDeleteOpen: false })}
          maxWidth='xs'
          fullWidth
        >
          <DialogTitle>Smazat uživatele?</DialogTitle>
          <DialogContent>
            <DialogContentText>
              Opravdu chcete smazat tohoto uživatele? Akci lze vrátit tlačítkem
              „Vrátit zpět“.
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button
              onClick={() => this.setState({ isConfirmDeleteOpen: false })}
            >
              Zrušit
            </Button>
            <Button
              onClick={this.confirmDelete}
              style={{ color: COLORS.onColor, background: COLORS.red }}
              variant='contained'
            >
              Smazat
            </Button>
          </DialogActions>
        </Dialog>
      </div>
    );
  }
}

Usermanager.propTypes = {
  classes: PropTypes.object.isRequired,
  users: PropTypes.array.isRequired,
  notify: PropTypes.object.isRequired,
};

export default withStyles(usermanagerStyles)(
  withNotify(withStore(users, 'users')(Usermanager)),
);
