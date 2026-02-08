import { useState } from 'react';
import PropTypes from 'prop-types';
import Typography from '@material-ui/core/Typography';
import ConfirmDialog from '../shifts/ConfirmDialog';
import CreateShiftDialog from '../shifts/CreateShiftDialog';
import ShiftEditorDialog from '../shifts/ShiftEditorDialog';
import { useNotify } from '../notify/Notify';
import { useStore } from '../../store/react.jsx';
import { shifts, users } from '../../store/app.js';
import { managerSettings } from '../../store/settings.js';
import { fillState, shiftByWeeks } from '../../domain/shift';
import ShiftCalendar, { initialView } from './ShiftCalendar';
import ManagerActions from './ManagerActions';
import EmptyState from './EmptyState';
import { useKeyDown } from './useKeyDown';

const ManagerCalendar = ({ filter, employeeFilter = null }) => {
  const allShifts = useStore(shifts);
  const allUsers = useStore(users);
  const { interestMode } = useStore(managerSettings);
  const notify = useNotify();
  const [date, setDate] = useState(() => new Date());
  const [view, setView] = useState(initialView);
  const [pendingSlot, setPendingSlot] = useState(null);
  const [editingShift, setEditingShift] = useState(null);
  // kept after closing so the confirm text survives the fade-out
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isConfirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  // Escape is left to the dialogs: MUI's Modal closes the top one and stops
  // the event. Focus stays trapped in an open dialog, so `n` typed there
  // (the lock warning in ManagerActions included) must not stack a new one.
  useKeyDown((e) => {
    if (
      e.key === 'n' &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      !e.target.closest('[role="dialog"]')
    ) {
      e.preventDefault();
      const start = new Date();
      start.setMinutes(0, 0, 0);
      const end = new Date(start);
      end.setHours(end.getHours() + 1);
      setPendingSlot({ start, end });
    }
  });

  const create = (draft, repeatWeeks) => {
    const toAdd = [draft];
    for (let w = 1; w < repeatWeeks; w++) toAdd.push(shiftByWeeks(draft, w));
    shifts.add(toAdd);
    setPendingSlot(null);
    notify.success(
      repeatWeeks > 1
        ? `Vytvořeno ${repeatWeeks} opakujících se směn`
        : 'Byla vložena nová směna',
    );
  };

  const openEditor = ({ id }) => {
    const stored = allShifts.find((s) => s.id === id);
    if (stored) setEditingShift({ ...stored });
  };

  const closeEditor = () => setEditingShift(null);

  const save = (shift) => {
    shifts.update(shift);
    closeEditor();
  };

  // Both copy the stored shift: the editor closes without saving, so copying
  // its unsaved draft would leave the original and the copy out of step.
  const storedShift = ({ id }) => allShifts.find((s) => s.id === id);

  const duplicate = (draft) => {
    const copy = { ...storedShift(draft), staffIds: [], interests: [] };
    shifts.add([copy]);
    closeEditor();
    notify.success(`Směna ${copy.title} byla zduplikována`);
  };

  const copyToNextWeek = (draft) => {
    shifts.add([
      {
        ...shiftByWeeks(storedShift(draft), 1),
        staffIds: [],
        interests: [],
        locked: false,
      },
    ]);
    closeEditor();
    notify.success('Směna zkopírována na příští týden');
  };

  const requestDelete = (draft) => {
    setDeleteTarget(draft);
    setConfirmDeleteOpen(true);
  };

  const confirmDelete = () => {
    const removed = allShifts.find((s) => s.id === deleteTarget.id);
    if (!removed) return;
    const { restore } = shifts.remove(removed.id);
    setConfirmDeleteOpen(false);
    closeEditor();
    notify.undo(`Směna „${removed.title}“ byla smazána`, restore);
  };

  // `event` is the calendar's display copy: update the stored shift by id
  const dropShift = ({ event, start, end, isAllDay }) =>
    shifts.move(event.id, { start, end, allDay: Boolean(isAllDay) });

  // A day clicked in month view arrives as midnight to midnight; the create
  // dialog has no time fields, so offer a day shift the editor can adjust.
  const selectSlot = ({ start, end }) => {
    if (start < end) {
      setPendingSlot({ start, end });
      return;
    }
    const dayStart = new Date(start);
    dayStart.setHours(8, 0, 0, 0);
    const dayEnd = new Date(start);
    dayEnd.setHours(16, 0, 0, 0);
    setPendingSlot({ start: dayStart, end: dayEnd });
  };

  const resizeShift = ({ event, start, end }) =>
    shifts.move(event.id, { start, end });

  // over capacity is still a reached capacity, so it shows under "full"
  const shownStates = [
    filter.empty && 'empty',
    filter.partial && 'partial',
    filter.full && 'full',
    filter.full && 'over',
  ];
  const visible = allShifts.filter(
    (s) =>
      shownStates.includes(fillState(s, allUsers)) &&
      (employeeFilter === null || s.staffIds.includes(employeeFilter)),
  );

  return (
    <div className='App'>
      <Typography
        variant='body2'
        color='textSecondary'
        style={{ marginBottom: 8 }}
      >
        Klikněte do kalendáře pro vytvoření nové směny · <kbd>N</kbd> = nová
        směna dnes
      </Typography>

      <ManagerActions date={date} view={view} />

      {visible.length === 0 && (
        <EmptyState>
          Žádné směny k zobrazení. Klikněte do kalendáře pro vytvoření nové
          směny.
        </EmptyState>
      )}

      <ShiftCalendar
        role='manager'
        shifts={visible}
        onSelectEvent={openEditor}
        onSelectSlot={selectSlot}
        onEventDrop={dropShift}
        onEventResize={resizeShift}
        onNavigate={setDate}
        view={view}
        onView={setView}
      />

      <ShiftEditorDialog
        shift={editingShift}
        interestMode={interestMode}
        onSave={save}
        onDelete={requestDelete}
        onDuplicate={duplicate}
        onCopyNextWeek={copyToNextWeek}
        onClose={closeEditor}
      />

      <ConfirmDialog
        open={isConfirmDeleteOpen}
        title='Smazat směnu?'
        confirmLabel='Smazat'
        destructive
        onConfirm={confirmDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      >
        Opravdu chcete smazat směnu „{deleteTarget?.title}“? Tuto akci lze
        vrátit pomocí tlačítka „Vrátit zpět“.
      </ConfirmDialog>

      <CreateShiftDialog
        slot={pendingSlot}
        onCreate={create}
        onClose={() => setPendingSlot(null)}
      />
    </div>
  );
};

ManagerCalendar.propTypes = {
  filter: PropTypes.shape({
    empty: PropTypes.bool.isRequired,
    partial: PropTypes.bool.isRequired,
    full: PropTypes.bool.isRequired,
  }).isRequired,
  employeeFilter: PropTypes.number,
};

export default ManagerCalendar;
