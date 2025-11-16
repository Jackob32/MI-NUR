import { staffOf } from '../domain/shift.js';

export function exportShiftsToCSV(shifts, users) {
  const headers = [
    'ID',
    'Název',
    'Začátek',
    'Konec',
    'Kapacita',
    'Obsazeno',
    'Uzamčeno',
    'Poznámka',
  ];
  const rows = shifts.map((shift) => [
    shift.id,
    `"${(shift.title || '').replace(/"/g, '""')}"`,
    new Date(shift.start).toLocaleString('cs-CZ'),
    new Date(shift.end).toLocaleString('cs-CZ'),
    shift.capacity,
    staffOf(shift, users).length,
    shift.locked ? 'Ano' : 'Ne',
    `"${(shift.note || '').replace(/"/g, '""')}"`,
  ]);
  const csv = [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\r\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `smeny_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
