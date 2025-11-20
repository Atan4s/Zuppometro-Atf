
import { GOOGLE_CLIENT_ID, ACTIVITY_LABELS } from '../constants';
import { ActivityType, Staff } from '../types';
import { format } from 'date-fns';

// Types for Google Identity Services
declare global {
  interface Window {
    google: any;
  }
}

let tokenClient: any;
let accessToken: string | null = null;

export const initGoogleAuth = (callback: (token: string) => void) => {
  if (typeof window.google === 'undefined') {
    console.error('Google GSI script not loaded');
    return;
  }

  tokenClient = window.google.accounts.oauth2.initTokenClient({
    client_id: GOOGLE_CLIENT_ID,
    scope: 'https://www.googleapis.com/auth/calendar',
    callback: (response: any) => {
      if (response.access_token) {
        accessToken = response.access_token;
        callback(response.access_token);
      }
    },
  });
};

export const loginToGoogle = () => {
  if (tokenClient) {
    tokenClient.requestAccessToken();
  } else {
    console.error('Token client not initialized. Check Client ID.');
    alert('Errore configurazione Google. Verifica il Client ID nel file constants.ts');
  }
};

export const syncActivitiesToCalendar = async (
  activities: Record<string, ActivityType[]>,
  staffList: Staff[],
  year: number,
  month: number
) => {
  if (!accessToken) throw new Error('Not authenticated');

  let count = 0;
  const errors = [];

  // Loop through all activities matching the month
  for (const [key, activityTypes] of Object.entries(activities)) {
    const [staffId, dateStr] = key.split('_');
    const date = new Date(dateStr);

    // Filter by requested month/year
    if (date.getFullYear() !== year || date.getMonth() !== month) continue;

    // Find staff name
    const staff = staffList.find((s) => s.id === staffId);
    const staffName = staff ? staff.name : 'Staff';

    // Create description from activities
    const summary = `${staffName}: ${activityTypes.map(t => ACTIVITY_LABELS[t] || t).join(', ')}`;
    
    // Create Event Object
    const event = {
      summary: `Turno: ${summary}`,
      description: `Attività registrate su StaffTrack Pro per ${staffName}`,
      start: {
        date: dateStr, // YYYY-MM-DD for all-day event
      },
      end: {
        date: dateStr, // Google requires same date for single-day all-day event? No, end date is exclusive.
      },
    };

    // For all-day events, end date should be start date + 1 day
    const endDate = new Date(date);
    endDate.setDate(endDate.getDate() + 1);
    event.end.date = format(endDate, 'yyyy-MM-dd');

    try {
      await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(event),
      });
      count++;
      // Rate limiting - wait a bit
      await new Promise(r => setTimeout(r, 100));
    } catch (e) {
      console.error('Error syncing event', e);
      errors.push(key);
    }
  }

  return { count, errors };
};
