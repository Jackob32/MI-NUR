import PropTypes from 'prop-types';
import TableRow from '@material-ui/core/TableRow';
import TableCell from '@material-ui/core/TableCell';
import Tooltip from '@material-ui/core/Tooltip';
import IconButton from '@material-ui/core/IconButton';
import Delete from '@material-ui/icons/Delete';
import Edit from '@material-ui/icons/Edit';
import RoleBadge from './RoleBadge';
import HoursBar from './HoursBar';

export default function UserRow({
  row,
  compact,
  scheduledHours,
  onEdit,
  onDelete,
  classes,
}) {
  // compact rows list a shift's staff: deleting there only unassigns
  const deleteLabel = compact ? 'Odebrat ze směny' : 'Odstranit uživatele';
  return (
    <TableRow key={row.id} hover>
      {!compact && <TableCell align='right'>{row.id}</TableCell>}
      <TableCell>{row.firstname}</TableCell>
      <TableCell>{row.lastname}</TableCell>
      {!compact && (
        <TableCell>{row.role && <RoleBadge role={row.role} />}</TableCell>
      )}
      <TableCell align='right'>
        <HoursBar
          contracted={Number(row.weeklyHours) || 0}
          scheduled={scheduledHours[row.id] || 0}
        />
      </TableCell>
      <TableCell
        style={{
          maxWidth: compact ? 160 : undefined,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {row.email}
      </TableCell>
      <TableCell className={classes.actionCell}>
        {onEdit && (
          <Tooltip title='Upravit uživatele'>
            <IconButton
              aria-label='Upravit uživatele'
              color='primary'
              onClick={() => onEdit(row.id)}
            >
              <Edit />
            </IconButton>
          </Tooltip>
        )}
        <Tooltip title={deleteLabel}>
          <IconButton
            aria-label={deleteLabel}
            className={classes.deleteButton}
            onClick={() => onDelete(row.id)}
          >
            <Delete />
          </IconButton>
        </Tooltip>
      </TableCell>
    </TableRow>
  );
}

UserRow.propTypes = {
  row: PropTypes.shape({
    id: PropTypes.number.isRequired,
    firstname: PropTypes.string,
    lastname: PropTypes.string,
    role: PropTypes.string,
    weeklyHours: PropTypes.number,
    email: PropTypes.string,
  }).isRequired,
  compact: PropTypes.bool.isRequired,
  scheduledHours: PropTypes.object.isRequired,
  onEdit: PropTypes.func,
  onDelete: PropTypes.func.isRequired,
  classes: PropTypes.object.isRequired,
};
