import moment from 'moment';
// Vite resolves 'moment' to its ESM build (dist/moment.js), so the locale must
// come from dist/ too; 'moment/locale/cs' registers into a second, CommonJS
// copy of moment and the calendar silently stays English.
import 'moment/dist/locale/cs';

// Czech everywhere: weekday/month names, 24h time, weeks start on Monday.
moment.locale('cs');
