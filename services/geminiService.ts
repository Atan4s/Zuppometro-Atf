import { GoogleGenAI } from "@google/genai";
import { StaffStats } from '../types';

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
};

export const generateAnnualReport = async (year: number, stats: StaffStats[]): Promise<string> => {
  const client = getClient();
  if (!client) {
    throw new Error("API Key mancante. Inserisci una API Key valida nelle impostazioni (simulata).");
  }

  const dataSummary = stats.map(s => `
    Nome: ${s.staffName}
    Totali Annuali:
    - Operativo (O.P.): ${s.yearly.OP}
    - Reperibilità (REP): ${s.yearly.REP}
    - Fuori Sede (SFS): ${s.yearly.SFS}
    - Ferie: ${s.yearly.FERIE}
  `).join('\n');

  const prompt = `
    Sei un esperto analista di risorse umane. Analizza i seguenti dati di attività del personale per l'anno ${year}.
    
    Dati:
    ${dataSummary}

    Fornisci un report conciso (massimo 300 parole) in italiano che evidenzi:
    1. Chi ha lavorato di più in operativo.
    2. Chi ha fatto più giorni di ferie e se ci sono squilibri evidenti.
    3. Un breve commento generale sulla distribuzione del carico di lavoro (Reperibilità/Fuori Sede).
    
    Usa una formattazione Markdown chiara.
  `;

  try {
    const response = await client.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text || "Impossibile generare il report.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Errore durante la generazione del report AI. Verifica la connessione o la chiave API.";
  }
};