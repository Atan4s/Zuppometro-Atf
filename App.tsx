
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Staff, ActivityMap, ViewMode, ActivityType, StaffStats, DailyStats } from './types';
import { ACTIVITY_COLORS, ACTIVITY_LABELS, ACTIVITY_ICONS, MONTH_NAMES } from './constants';
import { StaffManager } from './components/StaffManager';
import { AnnualView } from './components/AnnualView';
import { ActivityModal } from './components/ActivityModal';
import { isItalianHoliday } from './utils/holidays';
import { initGoogleAuth, loginToGoogle, syncActivitiesToCalendar } from './services/googleCalendarService';
import { ChevronLeft, ChevronRight, Calendar, BarChart3, Settings, Save, Upload, Check, X, Info, Clock, LogIn, RefreshCw } from 'lucide-react';
import { format, getDaysInMonth, getYear, getMonth, getDay, differenceInCalendarDays } from 'date-fns';
import { it } from 'date-fns/locale';

// Mock ID generator
const generateId = () => Math.random().toString(36).substr(2, 9);

// Initial State
const INITIAL_STAFF: Staff[] = [];

// Epoch for continuous rotation (Monday, Jan 1, 2024)
const ROTATION_EPOCH = new Date(2024, 0, 1);

export default function App() {
  // --- State ---
  const [staffList, setStaffList] = useState<Staff[]>(() => {
    const saved = localStorage.getItem('staffList');
    return saved ? JSON.parse(saved) : INITIAL_STAFF;
  });
  
  const [activities, setActivities] = useState<ActivityMap>(() => {
    const saved = localStorage.getItem('activities');
    if (!saved) return {};
    
    try {
      const parsed = JSON.parse(saved);
      // MIGRATION: Convert legacy single-string values to arrays if necessary
      const migrated: ActivityMap = {};
      Object.keys(parsed).forEach(key => {
        const val = parsed[key];
        if (Array.isArray(val)) {
          migrated[key] = val;
        } else if (typeof val === 'string') {
          // Convert single string to array
          migrated[key] = [val as ActivityType];
        }
      });
      return migrated;
    } catch (e) {
      return {};
    }
  });

  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<ViewMode>('CALENDAR');
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalData, setModalData] = useState<{staffId: string; staffName: string; day: number} | null>(null);

  const [showStaffManager, setShowStaffManager] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [lastSaveTime, setLastSaveTime] = useState<Date | null>(null);

  // Google Auth State
  const [isGoogleLogged, setIsGoogleLogged] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  // --- Refs for Auto-Save ---
  const staffListRef = useRef(staffList);
  const activitiesRef = useRef(activities);

  useEffect(() => { staffListRef.current = staffList; }, [staffList]);
  useEffect(() => { activitiesRef.current = activities; }, [activities]);

  // --- Persistence: Auto-Save every 30 seconds ---
  useEffect(() => {
    const saveToStorage = () => {
      localStorage.setItem('staffList', JSON.stringify(staffListRef.current));
      localStorage.setItem('activities', JSON.stringify(activitiesRef.current));
      setLastSaveTime(new Date());
    };

    setLastSaveTime(new Date());
    const intervalId = setInterval(saveToStorage, 30000);
    const handleBeforeUnload = () => saveToStorage();
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  // --- Google Auth Init ---
  useEffect(() => {
    // Initialize Google Auth client
    initGoogleAuth((token) => {
      setIsGoogleLogged(true);
      showNotification('Connesso a Google Calendar');
    });
  }, []);

  // --- Notifications ---
  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  // --- Logic Helpers ---
  const currentYear = getYear(currentDate);
  const currentMonth = getMonth(currentDate);
  const daysInMonth = getDaysInMonth(currentDate);
  const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const getKey = (staffId: string, day: number) => {
    const m = (currentMonth + 1).toString().padStart(2, '0');
    const d = day.toString().padStart(2, '0');
    return `${staffId}_${currentYear}-${m}-${d}`;
  };

  const getWorkDayStatus = (date: Date, team: 'A' | 'B'): boolean => {
    const diff = differenceInCalendarDays(date, ROTATION_EPOCH);
    const cycleIndex = ((diff % 14) + 14) % 14; 
    if (team === 'A') {
      return [0, 2, 4, 8, 10, 12, 13].includes(cycleIndex);
    } else {
      return [1, 3, 5, 6, 7, 9, 11].includes(cycleIndex);
    }
  };

  // --- Handlers ---
  const handleAddStaff = (name: string, team: 'A' | 'B') => {
    const newPerson: Staff = { id: generateId(), name, team };
    setStaffList([...staffList, newPerson]);
    showNotification(`Dipendente ${name} aggiunto.`);
  };

  const handleRemoveStaff = (id: string) => {
    if (window.confirm('Sei sicuro di voler eliminare questo dipendente? I dati verranno persi.')) {
      setStaffList(prev => prev.filter(s => s.id !== id));
      setActivities(prev => {
        const next = { ...prev };
        Object.keys(next).forEach(key => {
          if (key.startsWith(`${id}_`)) delete next[key];
        });
        return next;
      });
      showNotification('Dipendente e storico eliminati.');
    }
  };

  const handleBulkRemoveStaff = (ids: string[]) => {
    if (ids.length === 0) return;
    if (window.confirm(`Eliminare ${ids.length} dipendenti?`)) {
      setStaffList(prev => prev.filter(s => !ids.includes(s.id)));
      setActivities(prev => {
        const next = { ...prev };
        Object.keys(next).forEach(key => {
          const staffId = key.split('_')[0];
          if (ids.includes(staffId)) delete next[key];
        });
        return next;
      });
      showNotification(`${ids.length} dipendenti eliminati.`);
    }
  };

  const handleCellClick = (staff: Staff, day: number) => {
    setModalData({ staffId: staff.id, staffName: staff.name, day });
    setIsModalOpen(true);
  };

  const handleSaveActivities = (newSelected: ActivityType[]) => {
    if (!modalData) return;
    const key = getKey(modalData.staffId, modalData.day);
    const newActivitiesMap = { ...activities };
    
    if (newSelected.length === 0) {
      delete newActivitiesMap[key];
    } else {
      newActivitiesMap[key] = newSelected;
    }
    
    setActivities(newActivitiesMap);
  };

  const handlePrevMonth = () => setCurrentDate(new Date(currentYear, currentMonth - 1, 1));
  const handleNextMonth = () => setCurrentDate(new Date(currentYear, currentMonth + 1, 1));

  const handleExportData = () => {
    const data = {
      staffList: staffListRef.current,
      activities: activitiesRef.current,
      version: 2,
      exportDate: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup_stafftrack_${format(new Date(), 'yyyyMMdd')}.json`;
    a.click();
    showNotification('Backup scaricato.');
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = JSON.parse(evt.target?.result as string);
        if (data.staffList && data.activities) {
          setStaffList(data.staffList);
          // Check if import needs migration (string -> array)
          const importedActivities = data.activities;
          const migrated: ActivityMap = {};
          Object.keys(importedActivities).forEach(key => {
            const val = importedActivities[key];
            migrated[key] = Array.isArray(val) ? val : [val];
          });
          setActivities(migrated);
          showNotification('Dati importati correttamente.');
        } else {
          alert('Formato file non valido.');
        }
      } catch (err) {
        alert('Errore durante l\'importazione.');
      }
    };
    reader.readAsText(file);
  };

  const handleSyncToGoogle = async () => {
    if (!isGoogleLogged) {
      loginToGoogle();
      return;
    }

    const confirmMsg = `Vuoi sincronizzare le attività di ${MONTH_NAMES[currentMonth]} ${currentYear} sul tuo Google Calendar principale?`;
    if (!window.confirm(confirmMsg)) return;

    setIsSyncing(true);
    try {
      const result = await syncActivitiesToCalendar(activities, staffList, currentYear, currentMonth);
      showNotification(`Sincronizzati ${result.count} eventi.`);
    } catch (error) {
      console.error(error);
      showNotification('Errore durante la sincronizzazione.');
    } finally {
      setIsSyncing(false);
    }
  };

  // --- Statistics Calculation ---
  const calculateStats = useMemo((): StaffStats[] => {
    return staffList.map(person => {
      const monthly: DailyStats = { OP: 0, REP: 0, SFS: 0, FERIE: 0, RS: 0 };
      const yearly: DailyStats = { OP: 0, REP: 0, SFS: 0, FERIE: 0, RS: 0 };

      Object.entries(activities).forEach(([key, typesArray]) => {
        if (!key.startsWith(person.id)) return;
        const [_, dateStr] = key.split('_');
        const dateYear = parseInt(dateStr.split('-')[0]);
        const dateMonth = parseInt(dateStr.split('-')[1]) - 1;

        // Ensure we deal with an array (migration safety)
        const types = Array.isArray(typesArray) ? typesArray : [typesArray as unknown as ActivityType];

        types.forEach(type => {
          let statKey: keyof DailyStats | null = null;
          let incrementValue = 1;

          if (type === ActivityType.OP1 || (type as string) === 'O.P.') {
            statKey = 'OP';
            incrementValue = 1;
          } else if (type === ActivityType.OP2) {
            statKey = 'OP';
            incrementValue = 2;
          } else if (type === ActivityType.REP) statKey = 'REP';
          else if (type === ActivityType.SFS) statKey = 'SFS';
          else if (type === ActivityType.FERIE) statKey = 'FERIE';
          else if (type === ActivityType.RS) statKey = 'RS';

          if (statKey && dateYear === currentYear) {
            yearly[statKey] += incrementValue;
            if (dateMonth === currentMonth) {
              monthly[statKey] += incrementValue;
            }
          }
        });
      });

      return {
        staffId: person.id,
        staffName: person.name,
        team: person.team,
        monthly,
        yearly
      };
    });
  }, [staffList, activities, currentYear, currentMonth]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* --- Header --- */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-[1600px] mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-xl flex items-center justify-center text-white shadow-md">
              <Calendar className="w-6 h-6" />
            </div>
            <div className="flex flex-col">
              <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-700 to-purple-700 hidden md:block leading-none mb-1">
                StaffTrack Pro
              </h1>
              {lastSaveTime && (
                <span className="text-[10px] text-slate-400 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> 
                  Salvataggio auto: {format(lastSaveTime, 'HH:mm:ss')}
                </span>
              )}
            </div>
          </div>

          <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200 hidden md:flex">
            <button onClick={() => setViewMode('CALENDAR')} className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${viewMode === 'CALENDAR' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
              <Calendar className="w-4 h-4" /> <span>Calendario</span>
            </button>
            <button onClick={() => setViewMode('ANNUAL')} className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${viewMode === 'ANNUAL' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
              <BarChart3 className="w-4 h-4" /> <span>Riepilogo</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
             {/* Google Auth & Sync Buttons */}
             <button
              onClick={handleSyncToGoogle}
              disabled={isSyncing}
              className={`p-2 rounded-lg flex items-center gap-2 transition-all ${isGoogleLogged 
                ? 'text-indigo-600 bg-indigo-50 hover:bg-indigo-100' 
                : 'text-slate-500 hover:bg-slate-100'}`}
              title={isGoogleLogged ? "Sincronizza Mese" : "Login Google"}
            >
              {isSyncing ? (
                <RefreshCw className="w-5 h-5 animate-spin" />
              ) : (
                <LogIn className={`w-5 h-5 ${isGoogleLogged ? 'text-indigo-600' : ''}`} />
              )}
              <span className="hidden lg:inline font-medium text-sm">
                {isGoogleLogged ? 'Sync Calendar' : 'Login'}
              </span>
            </button>

            <div className="h-6 w-px bg-slate-200 mx-1"></div>

            <button onClick={handleExportData} className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg" title="Backup Dati">
              <Save className="w-5 h-5" />
            </button>
            <label className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer" title="Importa Backup">
              <Upload className="w-5 h-5" />
              <input type="file" className="hidden" accept=".json" onChange={handleImportData} />
            </label>
            <div className="h-6 w-px bg-slate-200 mx-1"></div>
            <button onClick={() => setShowStaffManager(!showStaffManager)} className={`p-2 rounded-lg ${showStaffManager ? 'bg-indigo-100 text-indigo-600' : 'text-slate-500 hover:bg-slate-100'}`} title="Gestisci Personale">
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </div>
        
        {/* Mobile Navigation Tab */}
        <div className="flex md:hidden border-t border-slate-100">
          <button onClick={() => setViewMode('CALENDAR')} className={`flex-1 py-2 text-xs font-bold flex items-center justify-center gap-1 ${viewMode === 'CALENDAR' ? 'text-indigo-600 bg-indigo-50' : 'text-slate-500'}`}>
            <Calendar className="w-3.5 h-3.5" /> Calendario
          </button>
          <button onClick={() => setViewMode('ANNUAL')} className={`flex-1 py-2 text-xs font-bold flex items-center justify-center gap-1 ${viewMode === 'ANNUAL' ? 'text-indigo-600 bg-indigo-50' : 'text-slate-500'}`}>
            <BarChart3 className="w-3.5 h-3.5" /> Riepilogo
          </button>
        </div>
      </header>

      {/* --- Main Content --- */}
      <main className="max-w-[1600px] mx-auto px-4 py-6">
        {notification && (
          <div className="fixed bottom-6 right-6 bg-slate-800 text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-3 animate-bounce-in z-[100]">
            <Check className="w-5 h-5 text-green-400" />
            {notification}
          </div>
        )}

        {/* Activity Selection Modal */}
        {modalData && (
          <ActivityModal
            isOpen={isModalOpen}
            staffName={modalData.staffName}
            date={new Date(currentYear, currentMonth, modalData.day)}
            currentActivities={activities[getKey(modalData.staffId, modalData.day)] || []}
            onSave={handleSaveActivities}
            onClose={() => setIsModalOpen(false)}
          />
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {showStaffManager && (
             <div className="lg:col-span-1 space-y-6">
                <StaffManager 
                  staffList={staffList} 
                  onAddStaff={handleAddStaff} 
                  onRemoveStaff={handleRemoveStaff}
                  onBulkRemoveStaff={handleBulkRemoveStaff}
                />
             </div>
          )}

          <div className={`${showStaffManager ? 'lg:col-span-3' : 'lg:col-span-4'} transition-all duration-300`}>
            {viewMode === 'CALENDAR' && (
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-[85vh]">
                
                {/* Controls & Legend */}
                <div className="p-3 border-b border-slate-200 flex flex-col sm:flex-row items-center justify-between bg-slate-50 gap-3">
                  <div className="flex items-center gap-4">
                    <button onClick={handlePrevMonth} className="p-2 hover:bg-white rounded-full shadow-sm border border-transparent hover:border-slate-200" title="Mese Precedente"><ChevronLeft className="w-5 h-5 text-slate-600" /></button>
                    <h2 className="text-lg font-bold text-slate-800 min-w-[160px] text-center leading-tight">
                      {MONTH_NAMES[currentMonth]} <span className="text-slate-400 font-normal text-base">{currentYear}</span>
                    </h2>
                    <button onClick={handleNextMonth} className="p-2 hover:bg-white rounded-full shadow-sm border border-transparent hover:border-slate-200" title="Mese Successivo"><ChevronRight className="w-5 h-5 text-slate-600" /></button>
                  </div>
                  
                  {/* Legend */}
                  <div className="flex flex-wrap items-center justify-center gap-3 text-[10px] text-slate-500">
                     <div className="flex items-center gap-1"><div className="w-3 h-3 bg-[#C4F7C3] border border-slate-300 rounded-sm"></div><span>Lavoro</span></div>
                     <div className="flex items-center gap-1"><div className="w-3 h-3 bg-white border border-slate-300 rounded-sm"></div><span>Riposo</span></div>
                     <div className="flex items-center gap-1"><div className="w-3 h-3 bg-[#FFCCCC] border border-red-200 rounded-sm"></div><span>Festivo</span></div>
                     <div className="h-4 w-px bg-slate-300 mx-1"></div>
                     <div className="flex items-center gap-1"><div className="w-3 h-3 bg-blue-600 rounded-sm"></div><span>O.P.</span></div>
                     <div className="flex items-center gap-1"><div className="w-3 h-3 bg-orange-100 border border-orange-300 rounded-sm"></div><span>REP</span></div>
                  </div>
                </div>

                {/* Calendar Grid */}
                <div className="flex-1 overflow-auto relative custom-scrollbar">
                  <div className="inline-block min-w-full align-middle">
                    <table className="min-w-full border-collapse">
                      <thead className="bg-slate-50 sticky top-0 z-20 shadow-sm">
                        <tr>
                          <th className="sticky left-0 z-30 bg-slate-50 p-3 text-left font-bold text-xs text-slate-500 uppercase tracking-wider border-b border-r border-slate-200 w-[160px] min-w-[160px]">
                            Personale
                          </th>
                          {daysArray.map(day => {
                            const date = new Date(currentYear, currentMonth, day);
                            const isHoliday = isItalianHoliday(date);
                            return (
                              <th key={day} className={`p-2 text-center text-xs font-bold border-b border-slate-200 min-w-[36px] ${isHoliday ? 'bg-[#FFCCCC] text-red-800' : 'bg-slate-50 text-slate-600'}`}>
                                <div>{day}</div>
                                <div className="text-[9px] font-normal mt-0.5">
                                  {format(date, 'EEEEE', { locale: it }).toUpperCase()}
                                </div>
                              </th>
                            );
                          })}
                          <th className="p-2 text-center text-xs font-bold border-b border-l border-slate-200 text-blue-600 bg-blue-50/50 min-w-[40px]">OP</th>
                          <th className="p-2 text-center text-xs font-bold border-b border-slate-200 text-orange-600 bg-orange-50/50 min-w-[40px]">REP</th>
                          <th className="p-2 text-center text-xs font-bold border-b border-slate-200 text-purple-600 bg-purple-50/50 min-w-[40px]">SFS</th>
                          <th className="p-2 text-center text-xs font-bold border-b border-slate-200 text-green-600 bg-green-50/50 min-w-[40px]">FER</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-slate-100">
                        {calculateStats.map((stat) => (
                          <tr key={stat.staffId} className="group hover:bg-slate-50/80 transition-colors">
                            <td className="sticky left-0 z-10 bg-white group-hover:bg-slate-50 p-3 text-sm font-medium text-slate-700 border-r border-slate-200 whitespace-nowrap shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                              <div className="flex items-center gap-2">
                                <span className={`flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold border ${stat.team === 'A' ? 'bg-indigo-100 text-indigo-700 border-indigo-200' : 'bg-emerald-100 text-emerald-700 border-emerald-200'}`}>
                                  {stat.team}
                                </span>
                                {stat.staffName}
                              </div>
                            </td>
                            {daysArray.map(day => {
                              const key = getKey(stat.staffId, day);
                              const acts = activities[key] || []; // Array of activities
                              const date = new Date(currentYear, currentMonth, day);
                              const isWorkDay = getWorkDayStatus(date, stat.team);
                              const isHoliday = isItalianHoliday(date);
                              
                              // Background Logic priority: Holiday > WorkDay > Rest
                              let bgClass = isWorkDay ? 'bg-[#C4F7C3]' : 'bg-white';
                              if (isHoliday) bgClass = 'bg-[#FFCCCC]';

                              return (
                                <td
                                  key={day}
                                  onClick={() => handleCellClick({ id: stat.staffId, name: stat.staffName, team: stat.team }, day)}
                                  className={`border-r border-slate-100 cursor-pointer text-center p-0.5 transition-all relative ${bgClass} hover:opacity-80`}
                                >
                                  {/* Multi-activity Container */}
                                  <div className="w-full h-8 flex flex-wrap gap-0.5 justify-center items-center content-center overflow-hidden">
                                    {acts.length > 0 ? (
                                      acts.map((act, idx) => {
                                        const shortLabel = act === ActivityType.OP1 ? '1' : act === ActivityType.OP2 ? '2' : act === ActivityType.FERIE ? 'F' : act === ActivityType.RS ? 'RS' : act.substring(0,1);
                                        const isSmall = acts.length > 1;
                                        return (
                                          <div 
                                            key={idx} 
                                            className={`
                                              flex items-center justify-center font-bold shadow-sm border border-transparent
                                              ${ACTIVITY_COLORS[act]}
                                              ${isSmall ? 'text-[8px] w-3.5 h-3.5 rounded-sm' : 'text-[10px] w-full h-full rounded'}
                                            `}
                                            title={ACTIVITY_LABELS[act]}
                                          >
                                            {isSmall && shortLabel === 'RS' ? 'RS' : isSmall ? '' : shortLabel}
                                          </div>
                                        )
                                      })
                                    ) : (
                                      <div className="w-full h-full hover:bg-black/5 rounded"></div>
                                    )}
                                  </div>
                                </td>
                              );
                            })}
                            <td className="text-center text-xs font-semibold text-slate-600 bg-blue-50/20 border-l border-slate-200">{stat.monthly.OP || '-'}</td>
                            <td className="text-center text-xs font-semibold text-slate-600 bg-orange-50/20">{stat.monthly.REP || '-'}</td>
                            <td className="text-center text-xs font-semibold text-slate-600 bg-purple-50/20">{stat.monthly.SFS || '-'}</td>
                            <td className="text-center text-xs font-semibold text-slate-600 bg-green-50/20">{stat.monthly.FERIE || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
            {viewMode === 'ANNUAL' && <AnnualView stats={calculateStats} year={currentYear} />}
          </div>
        </div>
      </main>
    </div>
  );
}
