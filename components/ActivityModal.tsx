
import React, { useState, useEffect } from 'react';
import { ActivityType } from '../types';
import { ACTIVITY_LABELS, ACTIVITY_ICONS, ACTIVITY_COLORS } from '../constants';
import { X, Check, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';

interface ActivityModalProps {
  isOpen: boolean;
  staffName: string;
  date: Date;
  currentActivities: ActivityType[];
  onSave: (activities: ActivityType[]) => void;
  onClose: () => void;
}

export const ActivityModal: React.FC<ActivityModalProps> = ({
  isOpen,
  staffName,
  date,
  currentActivities,
  onSave,
  onClose,
}) => {
  const [selected, setSelected] = useState<ActivityType[]>([]);

  useEffect(() => {
    if (isOpen) {
      setSelected(currentActivities || []);
    }
  }, [isOpen, currentActivities]);

  if (!isOpen) return null;

  const toggleActivity = (type: ActivityType) => {
    if (selected.includes(type)) {
      setSelected(selected.filter(a => a !== type));
    } else {
      setSelected([...selected, type]);
    }
  };

  const handleSave = () => {
    onSave(selected);
    onClose();
  };

  const handleClear = () => {
    onSave([]);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex justify-between items-center">
          <div>
            <h3 className="text-lg font-bold text-slate-800">{staffName}</h3>
            <p className="text-sm text-slate-500 capitalize">
              {format(date, 'EEEE d MMMM yyyy', { locale: it })}
            </p>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto custom-scrollbar">
          <div className="grid grid-cols-2 gap-3">
            {Object.values(ActivityType).map((type) => {
              const isChecked = selected.includes(type);
              const Icon = ACTIVITY_ICONS[type];
              
              return (
                <button
                  key={type}
                  onClick={() => toggleActivity(type)}
                  className={`
                    relative flex items-center gap-3 p-3 rounded-xl border-2 transition-all text-left
                    ${isChecked 
                      ? `border-indigo-500 bg-indigo-50 text-indigo-900` 
                      : 'border-slate-100 bg-white hover:border-slate-200 text-slate-600'
                    }
                  `}
                >
                  <div className={`
                    p-2 rounded-lg 
                    ${isChecked ? 'bg-indigo-200 text-indigo-700' : 'bg-slate-100 text-slate-400'}
                  `}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="font-bold text-sm">{ACTIVITY_LABELS[type].split(' (')[0]}</span>
                  
                  {isChecked && (
                    <div className="absolute top-2 right-2 text-indigo-600">
                      <Check className="w-4 h-4" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex gap-3">
          <button
            onClick={handleClear}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg font-bold transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            Pulisci
          </button>
          <button
            onClick={handleSave}
            className="flex-[2] flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 text-white hover:bg-indigo-700 rounded-lg font-bold shadow-md transition-all"
          >
            <Check className="w-5 h-5" />
            Salva Attività
          </button>
        </div>
      </div>
    </div>
  );
};
