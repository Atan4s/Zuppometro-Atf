
import React, { useState } from 'react';
import { StaffStats } from '../types';
import { generateAnnualReport } from '../services/geminiService';
import { Sparkles, Download, Loader2 } from 'lucide-react';

interface AnnualViewProps {
  stats: StaffStats[];
  year: number;
}

export const AnnualView: React.FC<AnnualViewProps> = ({ stats, year }) => {
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleGenerateReport = async () => {
    if (!process.env.API_KEY) {
      alert("API Key non configurata. Impossibile generare report AI.");
      return;
    }
    setLoading(true);
    try {
      const report = await generateAnnualReport(year, stats);
      setAiReport(report);
    } finally {
      setLoading(false);
    }
  };

  const downloadCSV = () => {
    const headers = ['Nome', 'Squadra', 'O.P.', 'REP', 'SFS', 'FERIE'];
    const rows = stats.map(s => [
      s.staffName,
      s.team,
      s.yearly.OP,
      s.yearly.REP,
      s.yearly.SFS,
      s.yearly.FERIE
    ]);
    
    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `staff_track_report_${year}.csv`;
    link.click();
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Riepilogo Annuale {year}</h2>
          <p className="text-slate-500">Panoramica totale delle attività per dipendente.</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={downloadCSV}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 shadow-sm transition-all font-medium"
          >
            <Download className="w-4 h-4" />
            Esporta CSV
          </button>
          {process.env.API_KEY && (
             <button
             onClick={handleGenerateReport}
             disabled={loading}
             className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg hover:from-indigo-700 hover:to-purple-700 shadow-md transition-all font-medium disabled:opacity-70"
           >
             {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
             Analisi AI
           </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 font-bold">Dipendente</th>
                <th className="px-6 py-4 text-center">SQ</th>
                <th className="px-6 py-4 text-center text-blue-600">O.P.</th>
                <th className="px-6 py-4 text-center text-orange-600">REP</th>
                <th className="px-6 py-4 text-center text-purple-600">SFS</th>
                <th className="px-6 py-4 text-center text-green-600">FERIE</th>
                <th className="px-6 py-4 text-center text-slate-700">Totale Giorni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stats.map((stat) => {
                const totalDays = stat.yearly.OP + stat.yearly.REP + stat.yearly.SFS + stat.yearly.FERIE;
                return (
                  <tr key={stat.staffId} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-900">{stat.staffName}</td>
                    <td className="px-6 py-4 text-center">
                      <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${stat.team === 'A' ? 'bg-indigo-100 text-indigo-700' : 'bg-emerald-100 text-emerald-700'}`}>
                        {stat.team}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center font-semibold bg-blue-50/30">{stat.yearly.OP}</td>
                    <td className="px-6 py-4 text-center font-semibold bg-orange-50/30">{stat.yearly.REP}</td>
                    <td className="px-6 py-4 text-center font-semibold bg-purple-50/30">{stat.yearly.SFS}</td>
                    <td className="px-6 py-4 text-center font-semibold bg-green-50/30">{stat.yearly.FERIE}</td>
                    <td className="px-6 py-4 text-center font-bold text-slate-600">{totalDays}</td>
                  </tr>
                );
              })}
              {stats.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-slate-400 italic">
                    Nessun dato disponibile per questo anno.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* AI Report Section */}
      {aiReport && (
        <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl border border-indigo-100 p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4 border-b border-indigo-100 pb-3">
            <Sparkles className="w-5 h-5 text-indigo-600" />
            <h3 className="text-lg font-bold text-indigo-900">Analisi Intelligente Gemini</h3>
          </div>
          <div className="prose prose-sm max-w-none text-slate-700 leading-relaxed whitespace-pre-line">
            {aiReport}
          </div>
        </div>
      )}
    </div>
  );
};
