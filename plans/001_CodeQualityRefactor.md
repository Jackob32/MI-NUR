# 001 Code Quality Refactor: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the MI-NUR demo into exemplary, self-explanatory code. Pull scheduling rules out of the 2,361-line `Calendar.jsx` into a tested domain core, give the shift data a single store, and split the UI into small single-purpose components. Behaviour stays the same apart from the bug fixes listed below.

**Architecture:**
- `src/domain/`: pure, framework-free modules (interest levels, shift rules, auto-assign), unit-tested with `node:test`.
- `src/store/`: small observable stores that own persistence to `localStorage`, exposed to React through hooks plus a HOC for class components that have not been converted yet.
- UI components only render and dispatch.

**Tech Stack:** React 17, Material-UI 3.9.4 (JSS `withStyles`), react-big-calendar 0.20, moment 2.31, Vite 7, pnpm, `node:test`.

**Spec:** the code-review brainstorm of 2026-11-29 (conversation). Its decisions are recorded in [Decisions](#decisions) below; that section is the spec this plan argues from.

## Global Constraints

- No framework upgrades: React 17, `@material-ui/core` 3.9.4, `react-router-dom` 4, `react-big-calendar` 0.20 and `moment` stay. Hooks are allowed (React 17).
- pnpm only. The test runner is `node:test` (`pnpm test`); no Jest or Vitest.
- New dev dependencies only where a task names them: Task 13 adds `eslint`, `eslint-plugin-react`, `eslint-plugin-react-hooks`, `prettier` and `typescript` (the last for `checkJs` only).
- UI copy stays Czech and unchanged, except the messages a task explicitly rewords.
- Storage keys stay readable until Task 14 migrates them: `shifts_events_v2`, `shifts_users_v2`, `shifts_settings_v1_<name>`, `shifts_session_v1`.
- Comments explain *why* only: no banner comments, no `(#NN)` tracker references, no JSDoc that restates a name.
- Domain modules import nothing from React, MUI or `src/storage.js`.
- The user makes every git commit. Each task ends by stopping for review; never run `git add` or `git commit`.
- Every task's verify command: `pnpm test && pnpm build`, plus the browser checks listed in the task, run on both `#/manager` and `#/employee`.

## Decisions

- **D1 Interest levels:** one list `INTEREST_LEVELS` is the only source for label, symbol, colour and priority. Tints are derived with `mix()`.
- **D2 Fill state:** `fillState(shift)` is `'empty' | 'partial' | 'full' | 'over'`.
  - `'over'` (more people than capacity) renders red, like `'empty'`, because both need attention.
  - It counts as *Plně* in the filters and stats, because the capacity is reached.
  - Occupancy % caps each shift at its capacity (as today).
- **D3 Week arithmetic:** shifting by weeks uses calendar weeks (`moment().add(n, 'week')`), never `n × 7 × 24 h`.
- **D4 Auto-assign** is one pure function with three strategies. Rules:
  - keep existing staff
  - never exceed capacity
  - never assign *Raději ne* or *Nemohu*
  - skip anyone who would overlap another shift, counting assignments made earlier in the same run
  - skip locked shifts
  - ordering per strategy is listed in Task 4
- **D5 One store per data set:** shifts, users and settings. Each store owns its persistence; components never call `saveEvents` or `saveUsers`.
- **D6 Naming:** see the [Naming table](#naming). It applies in every task that rewrites the named code.
- **D7 Identity:** after Task 14, shifts reference users by `id` only. Names are joined at render time.

## Naming

| Now | Becomes |
|---|---|
| `Cal` | `ManagerCalendar` / `EmployeeCalendar` over a shared `ShiftCalendar` |
| `auth` prop, user `type` | `role` (`'manager' \| 'employee'`) |
| `searchEmployee` (employee view) | `currentUserEmail` |
| `searchEmployee` (manager filter) | `employeeFilter` |
| `freeshifts` / `partialshifts` / `fullshifts` (manager) | `filter = { empty, partial, full }` |
| same props (employee) | `filter = { mine, open, booked, past }` |
| `dialoginfo` | `draft` |
| `idcnt` | removed; the store derives ids |
| `rows` (users) | `users` |
| `worktime` | `weeklyHours` (migrated in Task 14) |
| `handleOpen` | `unlockVisible` |
| `handleClickOpen` | `openEditor` |
| `addUserToEvent` | `toggleSignUp` |
| `manageLock` | `setLockInRange` |
| "event" for a shift | "shift" everywhere except react-big-calendar props |

## Review Focus

1. **Week copies across a DST change** (25 Oct 2026, 28 Mar 2027): a 06:00 shift must stay 06:00. Pinned in Task 3.
2. **Capacity lowered below the number assigned:** the tile colour, filter membership and stats must agree (D2). Pinned in Task 2.
3. **Existing browser data:** a `shifts_events_v2` payload saved by today's build must load unchanged after Tasks 6–7, and migrate losslessly in Task 14. Pinned in Tasks 6 and 14.
4. **Auto-assign with manual overlaps already present:** someone manually assigned to an overlapping shift must not be auto-assigned again, and locked shifts stay untouched. Pinned in Task 4.
5. **Undo after an unrelated change:** deleting shift A, editing shift B, then pressing *Vrátit zpět* must restore A and keep B's edit. Pinned in Task 6.

---

## Phase 1: Domain core

### Task 1: Interest levels as one source of truth

- **Status:** REVIEW_REQUIRED
- **allowed_paths:** `src/domain/interest.js`, `test/interest.test.js`, `src/constants/calendar.js`, `src/components/calendar/Event.jsx`, `src/components/calendar/Calendar.jsx`, `src/views/employee/pages/home.jsx`
- **verify:** `pnpm test && pnpm build`. Browser, employee view in interest mode: the five buttons, light tiles and legend look as before. Manager view: tile chips are still readable.
- **max_attempts:** 2

**Files:**
- Create: `src/domain/interest.js`, `test/interest.test.js`
- Modify:
  - `src/constants/calendar.js`: remove `INTEREST_LABELS`, `INTEREST_COLORS`, `INTEREST_PRIORITY`, `INTEREST_BUTTON_OPTIONS` and `AUTO_ASSIGN_ALGORITHMS`
  - `src/components/calendar/Event.jsx`: remove `LEVEL_CHIP`
  - `Calendar.jsx` and `views/employee/pages/home.jsx`: switch their imports

**Interfaces:**
- Produces:
  - `INTEREST_LEVELS: ReadonlyArray<{ id, label, symbol, color, rank }>`, in this order:
    - `want` · `Chci tuto směnu` · `★` · `#059669` · 1
    - `can` · `Mohu vzít` · `↑` · `#0284C7` · 2
    - `available` · `Jsem k dispozici` · `◎` · `#6B7280` · 3
    - `prefer_not` · `Raději ne` · `↓` · `#D97706` · `null`
    - `cannot` · `Nemohu` · `✗` · `#DC2626` · `null`
  - `levelById(id: string): Level | undefined`
  - `isEligible(id: string): boolean` (rank not null)
  - `byPreference(a: { level }, b: { level }): number` (lower rank first; ineligible last)

- [ ] **Step 1: Write the failing tests** in `test/interest.test.js`:

```js
test('levels are ordered from most to least willing', () => {
  assert.deepEqual(INTEREST_LEVELS.map((l) => l.id),
    ['want', 'can', 'available', 'prefer_not', 'cannot']);
});
test('only the first three levels are eligible', () => {
  assert.deepEqual(INTEREST_LEVELS.filter((l) => isEligible(l.id)).map((l) => l.id),
    ['want', 'can', 'available']);
  assert.equal(isEligible('unknown'), false);
});
test('byPreference sorts want < can < available < ineligible', () => {
  const sorted = ['cannot', 'available', 'want', 'prefer_not', 'can']
    .map((level) => ({ level })).sort(byPreference).map((i) => i.level);
  assert.deepEqual(sorted.slice(0, 3), ['want', 'can', 'available']);
});
```

- [ ] **Step 2:** Run `pnpm test`. Expected: FAIL, module `src/domain/interest.js` not found.
- [ ] **Step 3:** Implement the interface in `src/domain/interest.js` and freeze the array.
- [ ] **Step 4: Replace the consumers.**
  - Button tint: `mix(color, '#FFFFFF', 0.85)`. Button border: `mix(color, '#FFFFFF', 0.55)`.
  - Chip text on dark tiles: `mix(color, '#FFFFFF', 0.55)`. Chip background: `rgba(255,255,255,0.12)`.
  - Light-tile chips keep `inherit` (as today).
- [ ] **Step 5:** Run `pnpm test && pnpm build` and do the browser check. Then `grep -rn "INTEREST_PRIORITY\|INTEREST_LABELS\|LEVEL_CHIP" src` must print nothing.
- [ ] **Step 6:** Stop for review (the user commits).

### Task 2: Shift rules (fill state, overlap, hours)

- **Status:** REVIEW_REQUIRED
- **allowed_paths:** `src/domain/shift.js`, `test/shift.test.js`, `src/utils/shift.js`, `src/utils/index.js`, `src/functions.jsx`, `src/components/calendar/Calendar.jsx`, `src/views/manager/pages/usermanager.jsx`, `src/views/employee/pages/home.jsx`, `src/constants/colors.js`
- **verify:** `pnpm test && pnpm build`. Browser: lower a 3/3 shift's capacity to 2. It turns red, stays visible under *Plně obsazené*, the *Plně* stat includes it, and occupancy counts it as min(assigned, capacity) = 2 of 2.
- **max_attempts:** 2

**Interfaces:**
- Produces (in `src/domain/shift.js`):
  - `fillState(shift): 'empty' | 'partial' | 'full' | 'over'`
  - `overlaps(a: { start, end }, b: { start, end }): boolean` (touching ends do not overlap)
  - `durationHours(shift): number`
  - `scheduledHours(shifts, range?: { from: Date, to: Date }): Record<email, number>` (a shift counts if its `start` is inside the range)
  - `workload(email, shifts, now = new Date()): { totalShifts, weekHours, monthHours }` (ISO week and calendar month of `now`, rounded to 0.1)
  - `STATUS.over` in `src/constants/colors.js`, equal to `COLORS.red`
- Removes: `src/utils/shift.js` (its exports are replaced), the `_computeScheduledHours` and `getDoubleBookedEmployees` methods, and the 3 inline overlap loops in `Calendar.jsx` (lines ~705, ~782, ~845).

- [ ] **Step 1: Write the failing tests** in `test/shift.test.js`:

```js
const s = (capacity, n) => ({ capacity, employees: Array.from({ length: n }, (_, i) => ({ email: `u${i}` })) });
test('fillState covers every capacity relation', () => {
  assert.equal(fillState(s(3, 0)), 'empty');
  assert.equal(fillState(s(3, 2)), 'partial');
  assert.equal(fillState(s(3, 3)), 'full');
  assert.equal(fillState(s(2, 3)), 'over');
});
test('overlaps is exclusive at the edges', () => {
  const at = (h) => new Date(2026, 10, 30, h);
  assert.equal(overlaps({ start: at(6), end: at(14) }, { start: at(14), end: at(22) }), false);
  assert.equal(overlaps({ start: at(6), end: at(14) }, { start: at(13), end: at(15) }), true);
});
test('scheduledHours sums per email inside the range only', () => { /* two shifts in range, one outside; expect { a: 16, b: 8 } */ });
test('workload counts the ISO week and month of `now`', () => { /* now = Wed 2 Dec 2026; shifts Mon 30 Nov (8h) and Mon 7 Dec (8h) → { totalShifts: 2, weekHours: 8, monthHours: 8 } */ });
```

- [ ] **Step 2:** Run `pnpm test`. Expected: FAIL, module not found.
- [ ] **Step 3:** Implement `src/domain/shift.js`.
- [ ] **Step 4: Replace every hand-rolled copy.**
  - Calendar: tile colour, manager filters and stats switch on `fillState`, following D2.
  - Calendar: the manual-save warning and assign-from-interest use `overlaps`.
  - `usermanager.jsx` uses `scheduledHours(shifts, isoWeekOf(now))`.
  - Employee home uses `workload`.
  - Delete `src/utils/shift.js` and its re-exports in `utils/index.js` and `functions.jsx`.
- [ ] **Step 5:** Run verify and do the browser check above.
- [ ] **Step 6:** Stop for review.

### Task 3: Week arithmetic that respects DST

- **Status:** REVIEW_REQUIRED
- **allowed_paths:** `src/domain/shift.js`, `test/shift.test.js`, `src/components/calendar/Calendar.jsx`, `src/constants/calendar.js`
- **verify:** `pnpm test && pnpm build`. Browser: *Kopírovat týden* on the week of 19 Oct 2026 puts 06:00 shifts at 06:00 on 26 Oct.
- **max_attempts:** 2

**Interfaces:**
- Produces: `shiftByWeeks(shift, weeks: number): shift` (new `start`/`end`, all other fields kept; pure)
- Removes: `WEEK_MS` and the local `const WEEK = 7 * 24 * 60 * 60 * 1000` (`Calendar.jsx` ~272, ~365, ~398)

- [ ] **Step 1: Write the failing test.** The timezone must be pinned because CI runs in UTC:

```js
test('shiftByWeeks keeps wall-clock time across the October DST change', () => {
  process.env.TZ = 'Europe/Prague';
  const shift = { start: new Date(2026, 9, 19, 6), end: new Date(2026, 9, 19, 14) };
  const next = shiftByWeeks(shift, 1);
  assert.equal(next.start.getDate(), 26);
  assert.equal(next.start.getHours(), 6);
  assert.equal(next.end.getHours(), 14);
});
// same shape for 22 Mar 2027 → 29 Mar 2027, and weeks = 3 across both changes
```

- [ ] **Step 2:** Run `pnpm test`. Expected: FAIL. (Before this task, the naive arithmetic yields hour 5.)
- [ ] **Step 3:** Implement `shiftByWeeks` with `moment(date).add(weeks, 'week').toDate()`. Use it in the weekly-repeat create, *Na příští týden* and *Kopírovat týden*.
- [ ] **Step 4:** Run verify and do the browser check.
- [ ] **Step 5:** Stop for review.

### Task 4: Auto-assign as one pure function

- **Status:** REVIEW_REQUIRED
- **allowed_paths:** `src/domain/assign.js`, `test/assign.test.js`, `src/components/calendar/Calendar.jsx`
- **verify:** `pnpm test && pnpm build`. Browser, interest mode: MRV on the seed data reaches the same fill rate as today (96 %), per-shift *Přiřadit dle zájmu* and *Rovnoměrně* still work, and a locked shift is untouched by MRV.
- **max_attempts:** 2

**Interfaces:**
- Consumes: `isEligible`, `byPreference` (Task 1); `overlaps`, `durationHours`, `scheduledHours` (Task 2)
- Produces: `autoAssign(shifts, users, { strategy, only? }): { shifts, assigned: number, considered: number }`
  - `strategy` is `'greedy' | 'balanced' | 'mrv'`.
  - `only` is an optional `Set` of shift ids; when given, only those shifts are filled (the per-shift buttons pass one id).
  - Interests reference people by email; `users` resolves them. Unknown emails are skipped.
- **Order:**
  - `greedy`: shifts by `start` ascending; candidates by preference, then their order in `interests`.
  - `balanced`: shifts by `start`; candidates by preference, then fewest scheduled hours, updated as the run assigns.
  - `mrv`: repeatedly the pending shift with the smallest `eligible − freePlaces` (ties: earlier `start`); candidates by preference, then fewest hours.
- **Rules:** D4. Locked shifts are skipped even when listed in `only`; Calendar keeps showing *Směna je uzamčena* before it calls.
- Removes: the bodies of `handleAutoAssignShift`, `handleAutoAssignAll` and `handleAutoAssignMRV`. They become thin callers that dispatch the result and show the existing messages.

- [ ] **Step 1: Write the failing tests** in `test/assign.test.js`. The MRV case is the one greedy gets wrong:

```js
// A and B overlap in time; X wants both, Y can only do A.
const X = user('x'), Y = user('y');
const A = shift(1, '08-16', [want(X), can(Y)]);
const B = shift(2, '10-18', [want(X)]);
test('mrv fills the constrained shift first', () => {
  const { shifts } = autoAssign([A, B], [X, Y], { strategy: 'mrv' });
  assert.deepEqual(staff(shifts, 1), ['y']); assert.deepEqual(staff(shifts, 2), ['x']);
});
test('greedy takes shifts chronologically and leaves B empty', () => {
  const { shifts } = autoAssign([A, B], [X, Y], { strategy: 'greedy' });
  assert.deepEqual(staff(shifts, 1), ['x']); assert.deepEqual(staff(shifts, 2), []);
});
test('never assigns prefer_not or cannot', () => { /* only ineligible interests → assigned === 0 */ });
test('keeps existing staff and never exceeds capacity', () => { /* capacity 2, 1 assigned, 3 eligible → exactly 1 added */ });
test('skips a person manually assigned to an overlapping shift', () => { /* Review Focus 4 */ });
test('leaves locked shifts untouched even when listed in only', () => { /* … */ });
test('balanced prefers the person with fewer scheduled hours at equal preference', () => { /* … */ });
test('does not mutate its input', () => { /* deep-equal input before/after */ });
```

- [ ] **Step 2:** Run `pnpm test`. Expected: FAIL, module not found.
- [ ] **Step 3:** Implement `src/domain/assign.js`.
- [ ] **Step 4:** Replace the three Calendar handlers with calls to `autoAssign`.
- [ ] **Step 5:** Run verify and do the browser check.
- [ ] **Step 6:** Stop for review.

## Phase 2: Stores

### Task 5: Settings store

- **Status:** REVIEW_REQUIRED
- **allowed_paths:** `src/store/settings.js`, `src/store/createStore.js`, `test/store.test.js`, `src/components/settings/Settings.jsx`, `src/views/manager/pages/home.jsx`, `src/views/employee/pages/home.jsx`, `src/views/employee/pages/settings.jsx`, `src/constants/calendar.js`
- **verify:** `pnpm test && pnpm build`. Browser: toggling *Režim zájmu* in settings immediately changes the manager and employee calendars without a reload, and the choice persists after a reload.
- **max_attempts:** 2

**Interfaces:**
- Produces:
  - `createStore({ key, load, save, initial, storage = globalThis.localStorage })`, returning `{ get(), set(next | fn), subscribe(listener): unsubscribe }`. `storage` is injectable for tests.
  - `useStore(store)`: React hook (`useState` + `useEffect` subscribe).
  - `withStore(store, propName)`: HOC for class components until Phase 3.
  - `managerSettings`, a store with key `shifts_settings_v1_manager_global` and defaults `{ interestMode: false, employeeShowCapacity: true, employeeShowAssignees: true, employeeShowOnlyAvailable: false }`.
  - `notificationSettings`, a store with key `shifts_settings_v1_employee_notifications`.
- Removes: `STORAGE_SETTINGS_KEY`, `DEFAULT_MANAGER_SETTINGS`, every literal `'manager_global'`, and every `loadSettings` call made during render.

- [ ] **Step 1: Write the failing tests:**
  - `createStore` notifies subscribers on `set` and stops after unsubscribe.
  - It persists through an in-memory storage double.
  - It merges stored values over the defaults.
  - It survives unparsable JSON by falling back to the defaults.
- [ ] **Step 2:** Run `pnpm test`. Expected: FAIL.
- [ ] **Step 3:** Implement the stores and replace the consumers.
- [ ] **Step 4:** Run verify and do the browser check.
- [ ] **Step 5:** Stop for review.

### Task 6: Shifts and users stores

- **Status:** REVIEW_REQUIRED
- **allowed_paths:** `src/store/shifts.js`, `src/store/users.js`, `test/store.test.js`, `src/storage.js`, `src/data.jsx`
- **verify:** `pnpm test && pnpm build`. Not wired to the UI yet, so there is no browser check.
- **max_attempts:** 2

**Interfaces:**
- Consumes: `createStore` (Task 5), `moveShift`, `nextShiftId`, `parseCapacity` (`src/utils/events.js`, which moves to `src/domain/shift.js` in this task)
- Produces:
  - `shifts`, a store with key `shifts_events_v2` that revives `start`/`end` to `Date` on load. It seeds from `data.jsx` when empty.
  - Actions on `shifts`:
    - `add(drafts[])`: assigns ids via `nextShiftId`
    - `update(shift)`
    - `move(id, changes)`
    - `remove(id): { restore(): void }`: restore re-inserts at the original index, against the current list
    - `replace(nextShifts[])`: for auto-assign and bulk lock
  - `users`, a store with key `shifts_users_v2`, with actions `upsert(user)` and `remove(id): { restore() }`.
  - `employeeOptions()`, a selector replacing `getUserOptions`.

- [ ] **Step 1: Write the failing tests:**
  - A v2 payload captured from today's build (a fixture in the test) loads with `Date` instances (Review Focus 3).
  - `remove` + `update` of another shift + `restore` keeps both changes (Review Focus 5).
  - `add` never reuses an id after a reload.
  - `move` matches by id given a display copy (port the existing tests).
- [ ] **Step 2:** Run `pnpm test`. Expected: FAIL.
- [ ] **Step 3:** Implement the stores. `src/storage.js` keeps only the JSON helpers they use.
- [ ] **Step 4:** Run verify.
- [ ] **Step 5:** Stop for review.

### Task 7: Wire the UI to the stores

- **Status:** REVIEW_REQUIRED
- **allowed_paths:** `src/components/calendar/Calendar.jsx`, `src/views/**`, `src/components/autocomplete/Autocomplete.jsx`, `src/data.jsx`
- **verify:** `pnpm test && pnpm build`. Browser:
  - sign up as Lucie, switch to the manager without a reload: Lucie is on the shift
  - drag, resize, delete and undo still work
  - `grep -n "saveEvents\|saveUsers\|onEventsChange\|this.state.events" src -r` prints nothing
- **max_attempts:** 2

**Interfaces:**
- Consumes: `shifts`, `users`, `managerSettings`, `withStore`/`useStore` (Tasks 5–6)
- Removes: `Calendar`'s `events` and `idcnt` state, the 17 `saveEvents(...)` callbacks, `onEventsChange`, and the employee home's private `events` copy.

- [ ] **Step 1:** Replace every mutation in `Calendar.jsx` with a store action. Each handler keeps its current user-facing message.
- [ ] **Step 2:** Feed the user management page and the pickers from the `users` store.
- [ ] **Step 3:** Run verify and do the browser checks.
- [ ] **Step 4:** Stop for review.

## Phase 3: Split the calendar

### Task 8: Notifications

- **Status:** REVIEW_REQUIRED
- **allowed_paths:** `src/components/notify/Notify.jsx`, `src/index.jsx`, `src/components/calendar/Calendar.jsx`, `src/views/manager/pages/usermanager.jsx`
- **verify:** `pnpm test && pnpm build`. Browser: success, error and undo snackbars look as before, and only one is visible at a time (a new one replaces the old).
- **max_attempts:** 2

**Interfaces:**
- Produces:
  - `NotifyProvider` (mounted in `src/index.jsx`)
  - `useNotify(): { success(msg), error(msg), undo(msg, restore) }`
  - `withNotify` HOC
- Removes: `MySnackbarContent`, `styles1`, `variantIcon`, the three `Snackbar` blocks and their six state fields in Calendar, and the undo snackbar in `usermanager.jsx`.

- [ ] **Step 1:** Implement `Notify.jsx`. Undo calls the `restore` returned by Task 6's `remove`.
- [ ] **Step 2:** Replace the call sites, then run verify and do the browser check.
- [ ] **Step 3:** Stop for review.

### Task 9: Dialogs as components

- **Status:** REVIEW_REQUIRED
- **allowed_paths:** `src/components/shifts/*.jsx`, `src/components/calendar/Calendar.jsx`
- **verify:** `pnpm test && pnpm build`. Browser: create (including weekly repeat), edit, lock switch, interests panel, delete confirm, lock warning, employee detail with both interest and sign-up variants: everything is unchanged.
- **max_attempts:** 2

**Files to create in `src/components/shifts/`:**
- `ConfirmDialog.jsx`: `{ open, title, children, confirmLabel, destructive?, onConfirm, onCancel }`; used by both delete and the lock warning
- `CreateShiftDialog.jsx`: `{ slot, onCreate(draft, repeatWeeks), onClose }`
- `ShiftEditorDialog.jsx`: `{ shift, interestMode, onSave(shift), onDelete, onDuplicate, onCopyNextWeek, onAutoAssign(strategy), onClose }`. It owns its `draft` state.
- `ShiftDetailDialog.jsx`: `{ shift, currentUserEmail, interestMode, showCapacity, showAssignees, onInterest(level | null), onToggleSignUp, onClose }`

Apply the [Naming](#naming) table inside these files.

- [ ] **Step 1:** Extract the dialogs one at a time, running `pnpm build` and the matching browser check after each one.
- [ ] **Step 2:** Stop for review.

### Task 10: Role calendars and manager actions

- **Status:** REVIEW_REQUIRED
- **allowed_paths:** `src/components/shifts/*.jsx`, `src/components/calendar/*`, `src/views/manager/pages/home.jsx`, `src/views/employee/pages/home.jsx`
- **verify:** `pnpm test && pnpm build`. The full browser regression from the earlier session:
  - drag across days with no duplicate ids
  - recurring create
  - assigning from the picker
  - copy week, lock, CSV
  - interest flow: Lucie "Chci", Pepa "Nemohu", then the per-shift assign
  - employee sign-up, withdraw, and a locked shift refused
  - `wc -l` of every file in `src/components` ≤ 300
- **max_attempts:** 2

**Interfaces:**
- Produces:
  - `ShiftCalendar`: react-big-calendar wiring only (localizer, messages, components, styling via `shiftTileStyle(shift, viewer)`)
  - `ManagerCalendar`: `{ filter: { empty, partial, full }, employeeFilter }`
  - `EmployeeCalendar`: `{ filter: { mine, open, booked, past }, currentUserEmail }`
  - `ManagerActions`: stats + bulk buttons; reads the stores
  - `shiftTileStyle` lives in `src/components/shifts/tileStyle.js`. It is the current `eventStyleGetter` logic, keyed by `fillState` and viewer.
- Removes: `Calendar.jsx` (class `Cal`), `EventAgenda` (moves into `ShiftCalendar`) and the `firstevent` hint state. The hint becomes static text that is always visible.

- [ ] **Step 1:** Build the components and switch both home pages to them.
- [ ] **Step 2:** Delete `Calendar.jsx`.
- [ ] **Step 3:** Run verify, the full regression and the line-count check.
- [ ] **Step 4:** Stop for review.

## Phase 4: Finish

### Task 11: Dead code, comments, plurals

- **Status:** REVIEW_REQUIRED
- **allowed_paths:** `src/**`
- **verify:** `pnpm test && pnpm build`. `grep -rnE "/\* ──|\(#[0-9]+\)" src` prints nothing.
- **max_attempts:** 2

**Interfaces:**
- Produces: `plural(n, { one, few, other })` in `src/domain/czech.js`, backed by `new Intl.PluralRules('cs')`. It replaces `shiftsWord` and `understaffedPhrase`. Test: 1 → one, 2–4 → few, 0 and 5+ → other.
- **Removes:**
  - `msToHours`
  - `src/functions.jsx`, importing from `src/utils` directly
  - `this.bell`
  - unused rules in `src/styles.jsx`: `search*`, `menuButton`, `title`, the `*Avatar` rules, `chip*`, `inputRoot`, `inputInput`, `grow*`, `dense`, `menu`, `bigAvatar`; verify each with grep before deleting
  - Autocomplete's `MultiValue`, `Chip`, `NoSsr` and its `eslint-disable`
  - the unused `React` import in `data.jsx`
  - the `algorithm` field (no UI)
  - banner comments, `(#NN)` references, and JSDoc that restates names

- [ ] **Step 1:** Write the `plural` test.
- [ ] **Step 2:** Run it; it fails.
- [ ] **Step 3:** Implement `plural`.
- [ ] **Step 4:** Do the deletions.
- [ ] **Step 5:** Run verify.
- [ ] **Step 6:** Stop for review.

### Task 12: Styles from tokens only

- **Status:** REVIEW_REQUIRED
- **allowed_paths:** `src/**`
- **verify:** `pnpm test && pnpm build`. `grep -rnoE "#[0-9A-Fa-f]{6}" src --include=*.jsx` prints nothing (hex values live only in `src/constants/*.js` and `theme.jsx`), and `grep -c "style={{" ` gives ≤ 5 per file. Browser: screenshots of login, manager, employee, settings and user management match the current look.
- **max_attempts:** 2

- [ ] **Step 1:** Move inline styles into `withStyles` sheets that read `COLORS`, `STATUS` and `INTEREST_LEVELS`. Start with `RoleBadge` and `HoursBar`, then `Settings.jsx`, then the shift components.
- [ ] **Step 2:** Run verify, compare the screenshots, then stop for review.

### Task 13: Tooling

- **Status:** REVIEW_REQUIRED
- **allowed_paths:** `package.json`, `pnpm-lock.yaml`, `.prettierrc`, `.prettierignore`, `.gitattributes`, `eslint.config.js`, `jsconfig.json`, `.github/workflows/deploy.yml`, `src/domain/**`, `src/store/**`, then `src/**` for the formatting pass only
- **verify:** `pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm build`
- **max_attempts:** 2

- [x] **Step 1: Line endings.** Add `.gitattributes` with `* text=auto eol=lf`, then hand over. The user runs `git add --renormalize .` and commits the line-ending change on its own; agents never stage. Done: the index was already all LF (`git ls-files --eol`: 80 i/lf, 2 binary), so renormalize changes no content and `.gitattributes` is committed alone.
- [x] **Step 2: Formatting.** Add the devDependency `prettier` and the scripts `format` / `format:check`. Run `pnpm format` once; formatting-only, reviewed on its own.
- [x] **Step 3: Lint.** Add the devDependencies `eslint`, `eslint-plugin-react` and `eslint-plugin-react-hooks`, and an `eslint.config.js` flat config: recommended rules plus `react-hooks/rules-of-hooks: error` and `exhaustive-deps: error`. Script: `lint`. Also `@eslint/js` and `globals`: under pnpm the flat config can only import declared packages.
- [x] **Step 4: Type checks.** Add the devDependency `typescript`, and a `jsconfig.json` with `checkJs`, `strict` and `noEmit`, including `src/domain` and `src/store` only. Add JSDoc `@typedef` for `Shift`, `User`, `Interest` and `Level` in `src/domain/types.js`. Script: `typecheck`. Excluded: `src/store/app.js` (pulls in `seed.js`) and `src/store/react.jsx` (React 17 ships no types; `@types/react` is not a dependency). `maxNodeModuleJsDepth: 0` and `types: []` make a clean install check exactly the same files.
- [x] **Step 5: CI.** Run `format:check`, `lint` and `typecheck` before `test`.
- [ ] **Step 6:** Stop for review.

### Task 14: Identity by id (storage v3)

- **Status:** REVIEW_REQUIRED
- **allowed_paths:** `src/store/**`, `src/domain/**`, `test/**`, `src/components/**`, `src/views/**`, `src/data.jsx`, `src/session.js`
- **verify:** `pnpm test && pnpm build`. Browser:
  - with v2 data from the previous build in storage, the app loads and shows the same staff
  - renaming a user in user management updates every shift tile and dialog
  - changing a user's email keeps their shifts
- **max_attempts:** 2

**Interfaces:**
- Produces:
  - Shift: `{ …, staffIds: number[], interests: { userId, level }[] }`
  - User: `{ id, firstname, lastname, email, phone, role, weeklyHours }`
  - `migrateV2toV3(v2Shifts, v2Users): { shifts, users }`
    - map embedded employees and interest emails to ids, via `users` by email and then by id
    - drop people who can't be matched
    - rename `type` → `role` and `worktime` → `weeklyHours`
  - The stores write `shifts_events_v3` / `shifts_users_v3`, read v3 first, and otherwise migrate v2 once.

- [x] **Step 1: Write the failing tests:**
  - the Task 6 v2 fixture migrates losslessly: every original assignment and interest survives
  - an unknown email is dropped
  - a rename is visible through the join selector `staffOf(shift, users)`
- [x] **Step 2:** Run `pnpm test`. Expected: FAIL.
- [x] **Step 3:** Implement the migration. Switch `autoAssign`, `fillState` consumers and the UI to ids. Update `docs/HOW-IT-WORKS.md` (storage table).
- [x] **Step 4:** Run verify and do the browser checks.
- [ ] **Step 5:** Stop for review.

---

## Out of scope

- Upgrading React, MUI, react-router or react-big-calendar.
- Playwright end-to-end tests: worth adding after Task 10, as their own plan.
- Visual redesign.
