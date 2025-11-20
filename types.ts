
export enum ActivityType {
  OP1 = '1 O.P.',
  OP2 = '2 O.P.',
  REP = 'REP',
  SFS = 'SFS',
  FERIE = 'FERIE',
  RS = 'R.S.'
}

export interface Staff {
  id: string;
  name: string;
  team: 'A' | 'B';
}

// Key format: "staffId_YYYY-MM-DD"
// Value is now an ARRAY of ActivityType to support multiple selections
export type ActivityMap = Record<string, ActivityType[]>;

export interface DailyStats {
  OP: number;
  REP: number;
  SFS: number;
  FERIE: number;
  RS: number;
}

// Helper for checking stats
export interface StaffStats {
  staffId: string;
  staffName: string;
  team: 'A' | 'B';
  monthly: DailyStats;
  yearly: DailyStats;
}

export type ViewMode = 'CALENDAR' | 'ANNUAL' | 'SETTINGS';
