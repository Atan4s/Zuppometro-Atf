
import { ActivityType } from './types';
import { Briefcase, AlertTriangle, Shield, Palmtree, Coffee, Layers } from 'lucide-react';

// ⚠️ IMPORTANT: Replace this with your actual Google Cloud Client ID
// Enable "Google Calendar API" in your Google Cloud Console.
export const GOOGLE_CLIENT_ID = 'YOUR_GOOGLE_CLIENT_ID_HERE.apps.googleusercontent.com';

export const ACTIVITY_COLORS = {
  [ActivityType.OP1]: 'bg-blue-100 text-blue-700 border-blue-300 hover:bg-blue-200',
  [ActivityType.OP2]: 'bg-blue-600 text-white border-blue-700 hover:bg-blue-700 shadow-sm', // Distinctive dark blue
  [ActivityType.REP]: 'bg-orange-100 text-orange-700 border-orange-300 hover:bg-orange-200',
  [ActivityType.SFS]: 'bg-purple-100 text-purple-700 border-purple-300 hover:bg-purple-200',
  [ActivityType.FERIE]: 'bg-green-100 text-green-700 border-green-300 hover:bg-green-200',
  [ActivityType.RS]: 'bg-slate-200 text-slate-600 border-slate-300 hover:bg-slate-300', // Neutral for Rest
};

export const ACTIVITY_LABELS = {
  [ActivityType.OP1]: '1 O.P.',
  [ActivityType.OP2]: '2 O.P.',
  [ActivityType.REP]: 'Reperibilità (REP)',
  [ActivityType.SFS]: 'Serv. Fuori Sede (SFS)',
  [ActivityType.FERIE]: 'Ferie',
  [ActivityType.RS]: 'Riposo (R.S.)',
};

export const ACTIVITY_ICONS = {
  [ActivityType.OP1]: Briefcase,
  [ActivityType.OP2]: Layers,
  [ActivityType.REP]: AlertTriangle,
  [ActivityType.SFS]: Shield,
  [ActivityType.FERIE]: Palmtree,
  [ActivityType.RS]: Coffee,
};

export const MONTH_NAMES = [
  'Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
  'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'
];