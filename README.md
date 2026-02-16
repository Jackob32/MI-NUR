# MI-NUR: shift scheduler

Live demo: https://jackob32.github.io/MI-NUR/

![Manager view: weekly shift calendar with fill-state colours, stats and bulk actions](docs/manager.png)

It's a complete frontend: every screen and feature works, and the state persists in your browser's `localStorage` (clear site data to reset). There's no backend yet and login is faked with demo emails, see [Demo credentials](#demo-credentials). The code is MIT-licensed, so feel free to take it further; [Hooking up a backend](#hooking-up-a-backend) says where to start.

## About

I built this in 2018 for a UI design course at ČVUT FIT and later came back to it: newer tooling, a consistent look, a pile of bug fixes, same design. The UI is in Czech.

There are two sides to it:

- **Managers** plan shifts on a drag-and-drop calendar (create, edit, duplicate, lock, delete) and can auto-assign staff
- **Employees** sign up for shifts or withdraw, or, in interest mode, say how much they want each one on a 5-level scale

## What's different about it

Most shift-planning demos stop at a calendar where people click to sign up. This one goes further:

- **People say how much they want a shift, not just yes or no.** Five levels from _Chci tuto směnu_ to _Nemohu_, and the manager sees the counts on every tile.
- **Auto-assign handles the hard shifts first.** MRV fills the shift with the fewest willing people before the easy ones use them up, then evens out hours. Greedy and an even split are there too.
- **Mistakes are cheap.** Deleting a shift or a person, or taking someone off a shift, can be undone from the snackbar, and double-booking gets a warning before you save.
- **A wish never looks like a confirmed shift.** Solid tiles are facts; a light tile with a coloured edge is only your interest.
- **The rules live in plain, tested code.** Shifts, interest levels and auto-assign are pure functions in `src/domain/`, typed with JSDoc and covered by unit tests, with no React in sight.

## Features

More detail in [How it works](docs/HOW-IT-WORKS.md): shift management, the three ways people get onto a shift, and what isn't enforced.

### Manager view

- Drag-and-drop calendar: day / week / month / agenda; Czech locale, weeks start on Monday
- Create shifts by clicking a time slot (or press <kbd>N</kbd>), optionally repeating weekly
- Edit title, time, capacity, note, colour and lock state
- Duplicate a shift, copy it to next week, or copy the whole current week
- Lock or unlock every shift in the visible range (warns about understaffed shifts)
- Add and remove employees per shift, with double-booking warnings and undo
- **Auto-assign** from expressed interest: MRV, Greedy or Even distribution
- Filter by fill state and by employee
- Export shifts to CSV
- User management: create, edit and delete employees; weekly contracted vs. scheduled hours
- Settings: interest mode and what employees can see

### Employee view

- Calendar of own, open and fully booked shifts, plus live workload stats
- Sign up for or withdraw from a shift with one click
- **5-level interest system** when the manager enables interest mode
- Notification preferences and profile

### 5-level interest system

When interest mode is on, employees express availability instead of signing up directly:

| Level            | Symbol | Meaning                  | Auto-assign eligible |
| ---------------- | ------ | ------------------------ | -------------------- |
| Chci tuto směnu  | ★      | Wants this shift         | ✓                    |
| Mohu vzít        | ↑      | Can take it if needed    | ✓                    |
| Jsem k dispozici | ◎      | Available if no one else | ✓                    |
| Raději ne        | ↓      | Prefers not to           | ✗                    |
| Nemohu           | ✗      | Cannot take it           | ✗                    |

The manager's calendar tiles show live interest counts (e.g. ★2 ↑1 ◎3) and an amber dot when someone who wants or can take a shift isn't assigned yet. Employees see only their own answer.

### Auto-assign algorithms

**MRV – Minimum Remaining Values** _(recommended, toolbar)_
Fills the hardest-to-fill shifts first. For every pending shift it computes `slack = eligible_count − slots_needed` and processes the lowest-slack shift at each step, so easy shifts can't take employees that critical shifts depend on. Within a priority tier it prefers employees with fewer scheduled hours.

**Greedy**
Fills shifts in chronological order by priority: want → can → available.

**Rovnoměrné rozdělení (Even distribution)**
Like Greedy, but ties go to the employee with the fewest scheduled hours.

Greedy and Even are also available per shift, from the interests panel in the shift editor.

### Colour legend

| Colour   | Manager view                    | Employee view                  |
| -------- | ------------------------------- | ------------------------------ |
| 🔴 Red   | No one assigned (or overbooked) | Fully booked, no capacity left |
| 🟠 Amber | Partially filled                | —                              |
| 🟢 Green | Fully staffed                   | You are signed up              |
| ⬜ Slate | —                               | Open, capacity remaining       |

Assigned shifts are always solid green with ✓. In interest mode, a shift you only expressed interest in is a light tile with a coloured edge in your level's colour. Custom shift colours apply only in the manager view.

## Tech stack

| Technology                                                          | Version | Purpose                    |
| ------------------------------------------------------------------- | ------- | -------------------------- |
| [React](https://reactjs.org/)                                       | 17      | UI framework               |
| [Material-UI](https://v3.material-ui.com/)                          | v3      | Component library, theming |
| [React Big Calendar](https://jquense.github.io/react-big-calendar/) | 0.20    | Interactive calendar       |
| [React Router](https://v5.reactrouter.com/)                         | v4      | Hash-based routing         |
| [Moment.js](https://momentjs.com/)                                  | 2.31    | Dates, Czech locale        |
| [react-select](https://react-select.com/)                           | v2      | Employee pickers           |
| [Vite](https://vitejs.dev/)                                         | 7       | Build tool and dev server  |

The UI libraries are deliberately kept at their 2018-era major versions to preserve the original prototype. React 17 prints a few deprecation warnings from react-router 4 and react-big-calendar in the dev console. `pnpm audit` reports no known vulnerabilities.

## Getting started

Requires **Node.js ≥ 20.19** and **pnpm** (the version is pinned in `package.json` via `packageManager`; `corepack enable` picks it up).

```bash
git clone https://github.com/Jackob32/MI-NUR.git
cd MI-NUR
pnpm install
pnpm dev        # http://localhost:5173/MI-NUR/
```

```bash
pnpm test           # unit tests (node:test)
pnpm lint           # ESLint
pnpm typecheck      # tsc over the JSDoc types in src/domain and src/store
pnpm format         # Prettier, rewrites files
pnpm format:check   # Prettier, check only
pnpm build          # production build to dist/
pnpm preview        # serve dist/ locally
```

### Deployment

Every push to `master` runs `.github/workflows/deploy.yml`: `pnpm install --frozen-lockfile`, `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, then publishes `dist/` to GitHub Pages. One-time setup: **Settings → Pages → Source: GitHub Actions**.

## Demo credentials

No password is checked. On the login screen:

- **Vedoucí**: sign in as the manager, Jan Král (`jan.kral@gmail.com`)
- **Zaměstnanec**: sign in as the employee Pepa Novák (`pepa.novak@gmail.com`)
- **…nebo jako kterýkoli zaměstnanec**: any of the 10 seeded employees
- or type any stored user's email, including users you create in **Správa uživatelů**

In the employee view, the ⇄ button in the header switches between employees without logging out. All users share the same browser storage, so a sign-up made as Lucie is immediately visible to the manager.

## Project structure

```
src/
├── domain/               # Pure logic: fill state, overlaps, hours, validation, interest levels, auto-assign
├── store/                # localStorage-backed stores (shifts, users, settings), v2 migration, React hooks
├── constants/            # Design tokens and fill-state colours (colors.js), shift colour palette (calendar.js)
├── utils/                # Date formatting, CSV export
├── components/
│   ├── autocomplete/     # Searchable employee picker (react-select)
│   ├── calendar/         # Manager and employee calendars over a shared ShiftCalendar, toolbar, shift tile, bulk actions
│   ├── common/           # StatCard
│   ├── navigation/       # Top app bar with route-aware tabs
│   ├── notify/           # Snackbar messages, including undo
│   ├── settings/         # Manager and employee settings page
│   ├── shifts/           # Shift dialogs (create, edit, detail, confirm), staff and interest panels, tile colours
│   └── usertable/        # Paginated employee table with hours bar
├── views/
│   ├── manager/          # Manager shell, calendar home, user management
│   └── employee/         # Employee shell, calendar home, notification settings
├── routes/               # Manager and employee routes
├── pages/login.jsx       # Login page
├── seed.js               # Demo data: 10 users and shifts placed relative to today
├── data.jsx              # Navigation tabs per role, demo sign-in lookup
├── session.js            # Signed-in demo user
├── locale.js             # Czech moment locale
├── styles.jsx            # Shared JSS styles
└── theme.jsx             # Material-UI theme built from constants/colors.js
test/                     # node:test unit tests
```

## Hooking up a backend

There's no server on purpose, but adding one doesn't mean a rewrite:

- Shifts, users and settings are saved only through the stores in `src/store/`, and every store reads and writes through one `createStore`. Components just subscribe to the stores, so replacing `localStorage` with API calls stays in that folder (you'd make the writes async). The only other thing in storage is the fake sign-in in `src/session.js`, which real auth replaces anyway.
- The scheduling rules in `src/domain/` don't touch the browser or React, so the same functions can run on a Node server to check what clients send.
- Shifts point to people by id only, which maps straight onto two tables.

What you'd still need to build: real authentication, the API itself, server-side checks for the rules the UI only warns about (see [what isn't enforced](docs/HOW-IT-WORKS.md#what-is-not-enforced)), and syncing between users, since today everyone shares one browser's storage.

## Course context

This project was developed for the **MI-NUR** course (_Návrh uživatelského rozhraní_, User Interface Design) at [ČVUT FIT](https://fit.cvut.cz/). The course deliverables were:

1. **User requirements analysis**: identifying stakeholder needs through interviews and use-case modelling
2. **UX prototyping**: designing and iterating interaction flows for the manager and employee roles
3. **Functional demo**: a React prototype close enough to a real product to validate with test users

## License

[MIT](LICENSE)

_Originally created 2018 · Refreshed 2024–2026_
