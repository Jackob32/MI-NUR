import React, { useState } from 'react';
import PropTypes from 'prop-types';
import Typography from '@material-ui/core/Typography';
import ConfirmDialog from '../shifts/ConfirmDialog';
import CreateShiftDialog from '../shifts/CreateShiftDialog';
import ShiftEditorDialog from '../shifts/ShiftEditorDialog';
import { useNotify } from '../notify/Notify';
import { useStore } from '../../store/react.jsx';
import { shifts } from '../../store/app.js';
import { managerSettings } from '../../store/settings.js';
import { fillState, shiftByWeeks } from '../../domain/shift';
import ShiftCalendar, { initialView } from './ShiftCalendar';
import ManagerActions from './ManagerActions';
import EmptyState from './EmptyState';
import { useKeyDown } from './useKeyDown';

const staffedBy = (shift, text) =>
  shift.employees.some(
    (emp) =>
      emp.firstname.includes(text) ||
      emp.lastname.includes(text) ||
      `${emp.firstname} ${emp.lastname}`.includes(text) ||
      emp.email.includes(text),
  );

const ManagerCalendar = ({ filter, employeeFilter }) => {
  const allShifts = useStore(shifts);
  const { interestMode } = useStore(managerSettings);
  const notify = useNotify();
  const [date, setDate] = useState(() => new Date());
  const [view, setView] = useState(initialView);
  const [pendingSlot, setPendingSlot] = useState(null);
  const [editingShift, setEditingShift] = useState(null);
  // kept after closing so the confirm text survives the fade-out
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isConfirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useKeyDown((e) => {
    // the delete confirm opens over the editor, so it closes first; the lock
    // warning (ManagerActions) can't stack over either, its backdrop blocks tiles
    if (e.key === 'Escape') {
      if (isConfirmDeleteOpen) setConfirmDeleteOpen(false);
      else if (editingShift) closeEditor();
      else if (pendingSlot) setPendingSlot(null);
    } else if (e.key === 'n' && !editingShift && !pendingSlot) {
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

  // Duplicates the stored shift, so unsaved editor changes are not copied.
  const duplicate = (draft) => {
    const stored = allShifts.find((s) => s.id === draft.id);
    const copy = { ...stored, employees: [], interests: [] };
    shifts.add([copy]);
    closeEditor();
    notify.success(`Směna ${copy.title} byla zduplikována`);
  };

  const copyToNextWeek = (draft) => {
    shifts.add([
      {
        ...shiftByWeeks(draft, 1),
        employees: [],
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
  const moveShift = ({ event, start, end, isAllDay: droppedOnAllDaySlot }) => {
    const allDay =
      event.allDay && !droppedOnAllDaySlot
        ? false
        : !event.allDay && droppedOnAllDaySlot
          ? true
          : event.allDay;
    shifts.move(event.id, { start, end, allDay });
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
      shownStates.includes(fillState(s)) &&
      (employeeFilter === '' || staffedBy(s, employeeFilter)),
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
        viewer='manager'
        shifts={visible}
        onSelectEvent={openEditor}
        onSelectSlot={({ start, end }) => setPendingSlot({ start, end })}
        onEventDrop={moveShift}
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
        Opravdu chcete smazat směnu „{deleteTarget?.title}"? Tuto akci lze
        vrátit pomocí tlačítka „Vrátit zpět".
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
  employeeFilter: PropTypes.string,
};

ManagerCalendar.defaultProps = {
  employeeFilter: '',
};

export default ManagerCalendar;
