# How it works: shifts and assignment

This page describes the behaviour the demo implements: what a shift is, what a manager can do with it, and the three ways an employee ends up on a shift. All of it runs in the browser; state lives in `localStorage` (see [Data and reset](#data-and-reset)).

## Roles and demo users

| Role     | Who                                                              | Lands on     |
| -------- | ---------------------------------------------------------------- | ------------ |
| Manager  | Jan Král (`jan.kral@gmail.com`) and any user with role _Vedoucí_ | `#/manager`  |
| Employee | every user in **Správa uživatelů** with role _Zaměstnanec_       | `#/employee` |

Sign in from the login screen:

- **Vedoucí** / **Zaměstnanec** buttons: Jan or Pepa Novák in one click
- **…nebo jako kterýkoli zaměstnanec**: pick any employee from the list
- the email form: any stored user's email, case-insensitive; no password is checked

Users created in **Správa uživatelů** can sign in immediately. In the employee view, the ⇄ button in the header switches to another employee without logging out, which is the quickest way to test several people. Visiting the login screen ends the session, and opening `#/manager` or `#/employee` without a signed-in user of that role leads there.

In _Nastavení profilu_ an employee can change their name, which is saved like an edit in **Správa uživatelů**. The email is the sign-in, so it can't be changed there. Jan is built in rather than stored, so his name changes last until the page reloads.

## The shift

A shift has a title, start and end (any length, may cross midnight), a **capacity** (whole number ≥ 1), an optional note and colour, a **locked** flag, the list of assigned **employees** and the list of expressed **interests**.

Its fill state drives the manager's colours and filters:

| State      | Condition                             | Colour |
| ---------- | ------------------------------------- | ------ |
| Neobsazená | nobody assigned                       | red    |
| Částečně   | 1 … capacity − 1 assigned             | amber  |
| Plně       | exactly capacity assigned             | green  |
| Plně       | more than capacity assigned           | red    |

An overbooked shift is filtered and counted under _Plně_, since its capacity is reached, but its tile is red like an empty one because it needs fixing.

## Shift management (manager)

| Action | How | Notes |
| ------ | --- | ----- |
| Create | click or drag over an empty slot, or press <kbd>N</kbd> | title and capacity required; optional colour; _Opakovat týdně_ creates up to 12 weekly copies; a day clicked in month view starts as 08:00–16:00 |
| Edit | click a shift | title, time, capacity, note, colour, lock, assigned employees |
| Move | drag the shift | to another day or time; keeps its staff |
| Resize | drag the bottom edge | changes the end time |
| Duplicate | _Duplikovat_ in the editor | same slot, no staff, no interests; copies the saved shift, unsaved edits are discarded |
| Copy one shift forward | _Na příští týden_ in the editor | +7 days, no staff, unlocked; copies the saved shift, unsaved edits are discarded |
| Copy the week | _Kopírovat týden_ in the toolbar | every shift of the Monday–Sunday week on screen, +7 days, no staff, unlocked |
| Lock / unlock | _Uzamknout_ / _Odemknout_ in the toolbar, or the switch in the editor | toolbar acts on everything visible (day, week, month, or 30 days in Agenda); warns first if any shift is under 50 % staffed |
| Delete | _Odstranit_ → confirm | _Vrátit zpět_ in the snackbar restores it |
| Export | _Export CSV_ | all shifts, `;`-separated, UTF-8 with BOM (opens in Czech Excel) |

Locking only affects employees: they can no longer sign up for, or withdraw from, a locked shift. The manager can still edit, move and staff it.

## How employees get onto a shift

There are three paths. Which one employees see depends on **interest mode** (_Nastavení → Režim zájmu_).

### 1. Direct sign-up (interest mode off)

The employee clicks a shift in their calendar:

- not on it, capacity left → signed up
- already on it → withdrawn
- full → refused (_Směna je plně obsazena_)
- locked → refused (_Tato směna je uzamčena_)

Their tiles: solid green with ✓ = I am on it, slate = open, red = full (hidden unless _Obsazené směny_ is ticked). Custom shift colours chosen by the manager only apply in the manager view. Past shifts are hidden unless _Minulé směny_ is ticked.

### 2. Manual assignment (manager, any mode)

In the shift editor, pick a person in _Přidat zaměstnance_ → **Přidat**, or remove someone with the bin icon (undo available). Changes apply on **Uložit**. On save the manager is warned if anyone on the shift already works an overlapping shift. The save still goes through; it is a warning, not a block.

### 3. Interest + auto-assign (interest mode on)

Employees no longer sign up. Clicking a shift opens its detail and they pick one of five levels:

| Level            | Eligible for auto-assign | Priority |
| ---------------- | ------------------------ | -------- |
| Chci tuto směnu  | yes                      | 1        |
| Mohu vzít        | yes                      | 2        |
| Jsem k dispozici | yes                      | 3        |
| Raději ne        | no                       | —        |
| Nemohu           | no                       | —        |

The manager then fills shifts from those interests:

- **Per shift**, in the editor's _Vyjádřené zájmy_ panel:
  - _Přiřadit_ next to a person adds them (refused if the shift is full or they have an overlapping shift)
  - _Přiřadit dle zájmu_ fills free places by priority and stores the result at once, without waiting for **Uložit**
  - _Rovnoměrně_ does the same, but within a priority level prefers whoever has the fewest scheduled hours
- **All shifts at once**, from the toolbar:
  - **Auto-přiřadit (MRV)**, recommended: repeatedly picks the shift with the least slack (`eligible people − free places`) and fills it first, preferring higher priority and then fewer scheduled hours. Hard-to-fill shifts get their people before easy shifts use them up.
  - **Auto (Greedy)**: shifts in chronological order, by priority
  - **Auto (Rovnoměrně)**: chronological, by priority, then fewest hours

Every auto-assign path:

- keeps people already assigned
- never exceeds capacity
- never assigns _Raději ne_ or _Nemohu_
- skips anyone who would be double-booked
- leaves locked shifts alone

In the employee view, a shift you expressed interest in is a **light** tile with a coloured left edge in the colour of your level. Only a **solid** green tile with ✓ means you are actually assigned, so "Chci" is never mistaken for a confirmed shift. On the manager's tiles, the chips (★ ↑ ◎ ↓ ✗) count interests, and an amber dot means someone who wants or can take the shift isn't assigned yet.

## What is not enforced

This is a UX prototype, so some rules are advisory or absent:

- overlapping shifts are only warned about on manual save; employee sign-up does not check them
- moving or resizing a shift does not re-check overlaps
- the manager can lower capacity below the number of assigned people; the shift then shows red as overbooked
- contracted hours (_Úvazek_) are only displayed (weekly bar in user management), never enforced
- there is no real authentication: anyone can sign in as anyone

## Data and reset

Everything is stored per browser in `localStorage`:

| Key                    | Content                                 |
| ---------------------- | --------------------------------------- |
| `shifts_events_v3`     | shifts; staff and interests as user ids |
| `shifts_users_v3`      | users                                   |
| `shifts_settings_v1_*` | manager and notification settings       |
| `shifts_session_v1`    | signed-in email                         |

Shifts name people only by user id, so renaming a user or changing their email shows on every shift. Data saved by an older version under `shifts_events_v2` / `shifts_users_v2` (shifts held copies of the people) is converted once on the first load; anyone it cannot match to a user by email, or by id with the same first and last name, is dropped. The v2 keys are left untouched.

Tabs open on the same browser pick up each other's changes. Until the first change, the demo shows seed data placed relative to today. To start over, clear the site data in the browser (DevTools → Application → Clear storage).

## Tests

`pnpm test` runs the unit tests (`node:test`, no extra dependencies) from `test/`:

- `shift.test.js`: fill state, overlaps and double-booking, scheduled hours, ISO week ranges, DST-safe week copies, capacity parsing and shift validation, id allocation
- `assign.test.js`: the MRV, Greedy and Rovnoměrně auto-assign rules (priority, capacity, overlaps, locked shifts)
- `interest.test.js`: the five levels, eligibility and priority order
- `store.test.js`: persistence, sync between tabs, dropping corrupt entries, undo, and the v2 → v3 migration
- `tileStyle.test.js`: tile colours in the manager and employee views
- `colors.test.js`, `czech.test.js`: colour mixing and Czech plural forms

CI also runs `pnpm format:check`, `pnpm lint` and `pnpm typecheck` before the tests and the build.
