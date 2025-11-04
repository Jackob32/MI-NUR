import { useEffect, useRef } from 'react';

const FORM_FIELDS = ['INPUT', 'TEXTAREA', 'SELECT'];

// Shortcuts stay quiet while the user types into a form field. The listener is
// attached once and reads the latest handler, so it always sees fresh state.
export function useKeyDown(handler) {
  const latest = useRef(handler);
  useEffect(() => {
    latest.current = handler;
  });
  useEffect(() => {
    const listener = (e) => {
      if (FORM_FIELDS.includes(e.target && e.target.tagName)) return;
      latest.current(e);
    };
    document.addEventListener('keydown', listener);
    return () => document.removeEventListener('keydown', listener);
  }, []);
}
