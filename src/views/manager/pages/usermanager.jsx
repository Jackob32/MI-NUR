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
import Input from '@material-ui/core/Input';
import Select from '@material-ui/core/Select';
import Typography from '@material-ui/core/Typography';
import TextField from '@material-ui/core/TextField';
import PersonAdd from '@material-ui/icons/PersonAdd';
import Search from '@material-ui/icons/Search';
import InputAdornment from '@material-ui/core/InputAdornment';
import { scheduledHours, isoWeekRange } from '../../../domain/shift';
import { shifts, users } from '../../../store/app.js';
import { withStore } from '../../../store/react.jsx';
import Snackbar from '@material-ui/core/Snackbar';
import SnackbarContent from '@material-ui/core/SnackbarContent';

class Usermanager extends React.Component {
  constructor(props) {
    super(props);
    /* ── Scheduled hours this week, comparable with the weekly contract ── */
    const weekHours = scheduledHours(shifts.get(), isoWeekRange());

    this.state = {
      scheduledHours: weekHours,
      search: '',
      isEditModalOpen: false,
      isConfirmDeleteOpen: false,
      pendingDeleteId: null,
      lastDeletedUser: null,
      restoreDeleted: null,
      openUndo: false,
      edituser: {
        id: props.users.length,
        firstname: '',
        lastname: '',
        worktime: 0,
        email: '',
        type: 'employee',
      },
    };
  }

  handleClickOpen = () => this.setState({ isEditModalOpen: true });
  handleClose = () => this.setState({ isEditModalOpen: false });

  handleSubmit = () => {
    const user = {
      ...this.state.edituser,
      email: this.state.edituser.email.trim(),
      worktime: Number(this.state.edituser.worktime) || 0,
    };
    users.upsert(user);
    this.handleClose();
  };

  /* ── Confirm delete (#10) ─────────────────────────────────────────────── */
  handleDelete = (id) => {
    this.setState({ isConfirmDeleteOpen: true, pendingDeleteId: id });
  };

  confirmDelete = () => {
    const id = this.state.pendingDeleteId;
    const removed = this.props.users.find((item) => item.id === id);
    const { restore } = users.remove(id);
    this.setState({
      isConfirmDeleteOpen: false,
      pendingDeleteId: null,
      lastDeletedUser: removed,
      restoreDeleted: restore,
      openUndo: true,
    });
  };

  handleUndoDelete = () => {
    const { lastDeletedUser, restoreDeleted } = this.state;
    if (!lastDeletedUser) {
      this.setState({ openUndo: false });
      return;
    }
    restoreDeleted();
    this.setState({
      lastDeletedUser: null,
      restoreDeleted: null,
      openUndo: false,
    });
  };

  handleEdit = (id) => {
    const index = this.props.users.findIndex((item) => item.id === id);
    this.setState({ edituser: { ...this.props.users[index] } });
    this.handleClickOpen();
  };

  handleDialogChange = (prop) => (event) => {
    const val = event.target.value;
    this.setState((prevState) => ({
      edituser: { ...prevState.edituser, [prop]: val },
    }));
  };

  handleNewUser = () => {
    const nextId = Math.max(...this.props.users.map((r) => r.id), 0) + 1;
    this.setState({
      edituser: {
        id: nextId,
        firstname: '',
        lastname: '',
        worktime: 0,
        email: '',
        type: 'employee',
      },
    });
    this.handleClickOpen();
  };

  render() {
    const { classes } = this.props;
    const { edituser, search, scheduledHours } = this.state;
    const isNew = this.props.users.findIndex((r) => r.id === edituser.id) < 0;

    /* ── User search (#12) ────────────────────────────────────────────── */
    const filteredRows = search
      ? this.props.users.filter((r) =>
          (r.firstname + ' ' + r.lastname + ' ' + r.email)
            .toLowerCase()
            .includes(search.toLowerCase()),
        )
      : this.props.users;

    /* ── Work hours stats (#13) ───────────────────────────────────────── */
    const totalContracted = this.props.users.reduce(
      (s, r) => s + (Number(r.worktime) || 0),
      0,
    );
    const totalScheduled = Object.values(scheduledHours).reduce(
      (s, h) => s + h,
      0,
    );

    return (
      <div className={classes.pageRoot}>
        {/* ── Work hours summary (#13) ──────────────────────────────── */}
        <div
          style={{
            display: 'flex',
            gap: 12,
            marginBottom: 16,
            flexWrap: 'wrap',
          }}
        >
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

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 12,
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <Typography variant='h6' color='textSecondary'>
            Správa zaměstnanců
          </Typography>

          {/* ── Search (#12) ─────────────────────────────────────── */}
          <TextField
            placeholder='Hledat jméno nebo email…'
            value={search}
            onChange={(e) => this.setState({ search: e.target.value })}
            InputProps={{
              startAdornment: (
                <InputAdornment position='start'>
                  <Search style={{ fontSize: 18, color: '#94A3B8' }} />
                </InputAdornment>
              ),
            }}
            style={{ minWidth: 240 }}
            margin='none'
            variant='outlined'
            inputProps={{ style: { padding: '8px 12px' } }}
          />

          <Button
            variant='contained'
            color='primary'
            onClick={this.handleNewUser}
            style={{ minWidth: 160 }}
          >
            <PersonAdd style={{ marginRight: 8, fontSize: 18 }} />
            Nový uživatel
          </Button>
        </div>

        <Usertable
          data={filteredRows}
          scheduledHours={scheduledHours}
          onDelete={this.handleDelete}
          onEdit={this.handleEdit}
        />

        {/* ── Edit / create dialog ──────────────────────────────────── */}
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
                    value={edituser.firstname}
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
                    value={edituser.lastname}
                    onChange={this.handleDialogChange('lastname')}
                  />
                </FormControl>
              </Grid>
              <Grid item xs={12}>
                <FormControl fullWidth className={classes.formControl}>
                  <InputLabel htmlFor='edit-email'>Email</InputLabel>
                  <Input
                    id='edit-email'
                    type='email'
                    value={edituser.email}
                    onChange={this.handleDialogChange('email')}
                  />
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth className={classes.formControl}>
                  <InputLabel htmlFor='edit-type'>Role</InputLabel>
                  <Select
                    native
                    inputProps={{ id: 'edit-type' }}
                    value={edituser.type || 'employee'}
                    onChange={this.handleDialogChange('type')}
                  >
                    <option value='employee'>Zaměstnanec</option>
                    <option value='manager'>Vedoucí</option>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth className={classes.formControl}>
                  <InputLabel htmlFor='edit-worktime'>
                    Úvazek (h/týden)
                  </InputLabel>
                  <Input
                    id='edit-worktime'
                    type='number'
                    inputProps={{ min: 0 }}
                    value={edituser.worktime}
                    onChange={this.handleDialogChange('worktime')}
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
              disabled={
                !edituser.firstname || !edituser.lastname || !edituser.email
              }
            >
              {isNew ? 'Vytvořit' : 'Uložit'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* ── Confirm delete ───────────────────────────────────────── */}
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
              „Vrátit zpět".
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
              style={{ color: '#fff', background: '#DC2626' }}
              variant='contained'
            >
              Smazat
            </Button>
          </DialogActions>
        </Dialog>

        {/* ── Undo snackbar ─────────────────────────────────────────── */}
        <Snackbar
          anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
          open={this.state.openUndo}
          autoHideDuration={6000}
          onClose={() => this.setState({ openUndo: false })}
        >
          <SnackbarContent
            message={
              this.state.lastDeletedUser
                ? `Uživatel „${this.state.lastDeletedUser.firstname} ${this.state.lastDeletedUser.lastname}“ byl smazán`
                : 'Uživatel byl smazán'
            }
            action={
              <Button
                color='secondary'
                size='small'
                onClick={this.handleUndoDelete}
              >
                Vrátit zpět
              </Button>
            }
          />
        </Snackbar>
      </div>
    );
  }
}

Usermanager.propTypes = {
  classes: PropTypes.object.isRequired,
  users: PropTypes.array.isRequired,
};

export default withStyles(styles)(withStore(users, 'users')(Usermanager));
