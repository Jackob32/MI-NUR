import { defaultStorage } from './store/createStore.js';

// Demo only: the signed-in user is an email in localStorage, no auth
const SESSION_KEY = 'shifts_session_v1';
const storage = defaultStorage();

export function getSessionEmail() {
  try {
    return storage?.getItem(SESSION_KEY) ?? null;
  } catch {
    return null;
  }
}

export function setSessionEmail(email) {
  try {
    if (email) storage?.setItem(SESSION_KEY, email);
    else storage?.removeItem(SESSION_KEY);
  } catch {
    /* storage unavailable: the demo falls back to the default users */
  }
}
