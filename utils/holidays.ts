
import { getYear, getMonth, getDate, addDays } from 'date-fns';

// Helper to calculate Easter (Western) using limits
function getEaster(year: number): Date {
  const f = Math.floor;
  const G = year % 19;
  const C = f(year / 100);
  const H = (C - f(C / 4) - f((8 * C + 13) / 25) + 19 * G + 15) % 30;
  const I = H - f(H / 28) * (1 - f(29 / (H + 1)) * f((21 - G) / 11));
  const J = (year + f(year / 4) + I + 2 - C + f(C / 4)) % 7;
  const L = I - J;
  const month = 3 + f((L + 40) / 44);
  const day = L + 28 - 31 * f(month / 4);

  // Month in JS Date is 0-indexed (3 = April, 2 = March)
  return new Date(year, month - 1, day);
}

export const isItalianHoliday = (date: Date): boolean => {
  const year = getYear(date);
  const month = getMonth(date); // 0-indexed
  const day = getDate(date);

  // Fixed Holidays
  // 1 Jan, 6 Jan, 25 Apr, 1 May, 2 Jun, 29 Jun (Requested), 15 Aug, 1 Nov, 8 Dec, 25 Dec, 26 Dec
  const fixedHolidays = [
    { m: 0, d: 1 },   // Capodanno
    { m: 0, d: 6 },   // Epifania
    { m: 3, d: 25 },  // Liberazione
    { m: 4, d: 1 },   // Lavoro
    { m: 5, d: 2 },   // Repubblica
    { m: 5, d: 29 },  // SS Pietro e Paolo (Requested)
    { m: 7, d: 15 },  // Ferragosto
    { m: 10, d: 1 },  // Ognissanti
    { m: 11, d: 8 },  // Immacolata
    { m: 11, d: 25 }, // Natale
    { m: 11, d: 26 }, // S. Stefano
  ];

  const isFixed = fixedHolidays.some(h => h.m === month && h.d === day);
  if (isFixed) return true;

  // Variable Holidays (Easter & Easter Monday)
  const easter = getEaster(year);
  const pasquetta = addDays(easter, 1);

  if (month === getMonth(easter) && day === getDate(easter)) return true;
  if (month === getMonth(pasquetta) && day === getDate(pasquetta)) return true;

  return false;
};
