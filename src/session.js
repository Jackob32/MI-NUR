/* ── Who is signed in (demo only: an email in localStorage, no auth) ─────── */
const SESSION_KEY = 'shifts_session_v1';

export function getSessionEmail() {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch (e) {
    return null;
  }
}

export function setSessionEmail(email) {
  try {
    if (email) localStorage.setItem(SESSION_KEY, email);
    else localStorage.removeItem(SESSION_KEY);
  } catch (e) {
    /* storage unavailable: the demo falls back to the default users */
  }
}
