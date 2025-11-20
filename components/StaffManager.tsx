
import React, { useState } from 'react';
import { Staff } from '../types';
import { UserPlus, Trash2, Users, CheckSquare, Square, X } from 'lucide-react';

interface StaffManagerProps {
  staffList: Staff[];
  onAddStaff: (name: string, team: 'A' | 'B') => void;
  onRemoveStaff: (id: string) => void;
  onBulkRemoveStaff: (ids: string[]) => void;
}

export const StaffManager: React.FC<StaffManagerProps> = ({ staffList, onAddStaff, onRemoveStaff, onBulkRemoveStaff }) => {
  const [newName, setNewName] = useState('');
  const [selectedTeam, setSelectedTeam] = useState<'A' | 'B'>('A');
  
  // Selection Mode State
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const handleAdd = () => {
    if (newName.trim()) {
      onAddStaff(newName.trim(), selectedTeam);
      setNewName('');
    }
  };

  const toggleSelection = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === staffList.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(staffList.map(s => s.id)));
    }
  };

  const handleBulkDelete = () => {
    onBulkRemoveStaff(Array.from(selectedIds));
    setSelectedIds(new Set());
    setIsSelectionMode(false);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col h-full max-h-[600px]">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-100 rounded-lg">
            <Users className="w-6 h-6 text-indigo-600" />
          </div>
          <h2 className="text-xl font-bold text-slate-800">Personale</h2>
        </div>
      </div>

      {/* Add Staff Form - Only visible if NOT in selection mode */}
      {!isSelectionMode && (
        <div className="flex flex-col gap-3 mb-6 animate-fade-in">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nome nuovo dipendente..."
            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
          />
          
          <div className="flex items-center justify-between gap-2">
            <div className="flex bg-slate-100 p-1 rounded-lg flex-1">
              <button
                onClick={() => setSelectedTeam('A')}
                className={`flex-1 px-2 py-1.5 rounded-md text-sm font-bold transition-all ${
                  selectedTeam === 'A' 
                  ? 'bg-white text-indigo-600 shadow-sm ring-1 ring-slate-200' 
                  : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                SQ A
              </button>
              <button
                onClick={() => setSelectedTeam('B')}
                className={`flex-1 px-2 py-1.5 rounded-md text-sm font-bold transition-all ${
                  selectedTeam === 'B' 
                  ? 'bg-white text-indigo-600 shadow-sm ring-1 ring-slate-200' 
                  : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                SQ B
              </button>
            </div>
            
            <button
              onClick={handleAdd}
              disabled={!newName.trim()}
              className="px-3 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
            >
              <UserPlus className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between mb-2 border-b border-slate-100 pb-2">
        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
          {isSelectionMode ? `Selezionati: ${selectedIds.size}` : `Lista (${staffList.length})`}
        </span>
        
        <button 
          onClick={() => {
            setIsSelectionMode(!isSelectionMode);
            setSelectedIds(new Set());
          }}
          className={`text-xs font-bold px-2 py-1 rounded transition-colors ${isSelectionMode ? 'text-slate-500 bg-slate-100' : 'text-indigo-600 hover:bg-indigo-50'}`}
        >
          {isSelectionMode ? 'Annulla' : 'Seleziona / Elimina'}
        </button>
      </div>

      {isSelectionMode && staffList.length > 0 && (
        <div className="flex items-center gap-2 mb-2 px-2">
          <button onClick={toggleSelectAll} className="text-xs text-slate-500 hover:text-indigo-600 flex items-center gap-1">
             {selectedIds.size === staffList.length ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
             Seleziona tutti
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar space-y-2 min-h-0">
        {staffList.length === 0 ? (
          <p className="text-slate-400 text-center py-4 italic text-sm">Nessun dipendente.</p>
        ) : (
          staffList.map((person) => (
            <div 
              key={person.id} 
              className={`flex items-center justify-between p-2.5 rounded-lg transition-all border ${
                isSelectionMode 
                  ? (selectedIds.has(person.id) ? 'bg-red-50 border-red-200' : 'bg-white border-slate-100 hover:border-slate-300 cursor-pointer')
                  : 'bg-slate-50 border-slate-100 hover:bg-slate-100'
              }`}
              onClick={() => isSelectionMode && toggleSelection(person.id)}
            >
              <div className="flex items-center gap-3 overflow-hidden">
                {isSelectionMode && (
                  <div className={`text-slate-400 ${selectedIds.has(person.id) ? 'text-red-500' : ''}`}>
                    {selectedIds.has(person.id) ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5" />}
                  </div>
                )}
                
                <div className={`w-7 h-7 min-w-[28px] rounded-full flex items-center justify-center text-[10px] font-bold border ${person.team === 'A' ? 'bg-indigo-100 text-indigo-700 border-indigo-200' : 'bg-emerald-100 text-emerald-700 border-emerald-200'}`}>
                  {person.team}
                </div>
                <span className={`font-medium truncate text-sm ${isSelectionMode && selectedIds.has(person.id) ? 'text-red-700' : 'text-slate-700'}`}>
                  {person.name}
                </span>
              </div>
              
              {!isSelectionMode && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveStaff(person.id);
                  }}
                  className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-md transition-all"
                  title="Elimina singolo"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))
        )}
      </div>

      {/* Bulk Delete Action Bar */}
      {isSelectionMode && (
        <div className="mt-4 pt-3 border-t border-slate-100 animate-slide-up">
          <button
            onClick={handleBulkDelete}
            disabled={selectedIds.size === 0}
            className="w-full py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-all"
          >
            <Trash2 className="w-4 h-4" />
            Elimina {selectedIds.size} Selezionati
          </button>
        </div>
      )}
    </div>
  );
};
