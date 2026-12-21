'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Plus, Trash2, AlertTriangle, FileText } from 'lucide-react';

interface OnboardingItem {
  id: string;
  title: string;
  expectedResult: string | null;
  kpi: string | null;
  targetValue: string | null;
  dueDate: string | null;
  verificationMethod: string | null;
  outcome: string;
  evidences: string | null;
  expectedAutonomy: number;
  achievedAutonomy: number | null;
  priority: string;
}

interface OnboardingPhase {
  id: string;
  period: 'DAYS_30' | 'DAYS_60' | 'DAYS_90';
  status: string;
  items: OnboardingItem[];
}

interface LibraryActivity {
  id: string;
  title: string;
  expectedResult: string | null;
  kpi: string | null;
  suggestedPeriod: string | null;
  suggestedAutonomy: number | null;
  roleId: string | null;
}

const PERIOD_LABELS: Record<string, string> = {
  DAYS_30: 'Primi 30 giorni',
  DAYS_60: 'Dal giorno 31 al giorno 60',
  DAYS_90: 'Dal giorno 61 al giorno 90',
};

const AUTONOMY_LABELS: Record<number, string> = {
  1: '1 - Affiancamento costante',
  2: '2 - Operatività assistita',
  3: '3 - Autonomia parziale',
  4: '4 - Piena autonomia',
  5: '5 - Autonomia proattiva',
};

export default function OnboardingDetailPage() {
  const params = useParams<{ id: string }>();
  const [plan, setPlan] = useState<{ id: string; companyId: string; roleId: string | null; phases: OnboardingPhase[] } | null>(null);
  const [person, setPerson] = useState<{ firstName: string; lastName: string } | null>(null);
  const [activePeriod, setActivePeriod] = useState<'DAYS_30' | 'DAYS_60' | 'DAYS_90'>('DAYS_30');
  const [library, setLibrary] = useState<LibraryActivity[]>([]);
  const [showAllLibrary, setShowAllLibrary] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Add item form
  const [selectedActivityId, setSelectedActivityId] = useState('');
  const [title, setTitle] = useState('');
  const [expectedResult, setExpectedResult] = useState('');
  const [kpi, setKpi] = useState('');
  const [expectedAutonomy, setExpectedAutonomy] = useState(3);
  const [saveToLibrary, setSaveToLibrary] = useState(false);
  const [showEvalPreview, setShowEvalPreview] = useState(false);

  async function loadPlan() {
    const [planRes, actRes] = await Promise.all([
      fetch(`/api/onboarding/${params.id}`),
      fetch('/api/activities'),
    ]);
    if (planRes.ok) {
      const data = await planRes.json();
      setPlan(data.plan);
      setPerson(data.person);
    }
    if (actRes.ok) {
      setLibrary((await actRes.json()).activities || []);
    }
  }

  useEffect(() => {
    loadPlan();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  if (!plan) return <p className="text-sm text-slate-500">Caricamento scheda onboarding...</p>;

  const currentPhase = plan.phases.find((ph) => ph.period === activePeriod);

  const filteredLibrary = library.filter((act) => {
    const matchesSearch = act.title.toLowerCase().includes(searchTerm.toLowerCase());
    if (showAllLibrary) return matchesSearch;
    const matchesRole = !plan.roleId || !act.roleId || act.roleId === plan.roleId;
    const matchesPeriod = !act.suggestedPeriod || act.suggestedPeriod === activePeriod;
    return matchesSearch && matchesRole && matchesPeriod;
  });

  function handleSelectFromLibrary(actId: string) {
    setSelectedActivityId(actId);
    const found = library.find((a) => a.id === actId);
    if (found) {
      setTitle(found.title);
      setExpectedResult(found.expectedResult || '');
      setKpi(found.kpi || '');
      setExpectedAutonomy(found.suggestedAutonomy || 3);
    }
  }

  async function handleAddItem(e: React.FormEvent) {
    e.preventDefault();
    if (!currentPhase || !title.trim()) return;
    const res = await fetch(`/api/onboarding/${plan!.id}/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phaseId: currentPhase.id,
        sourceActivityId: selectedActivityId || undefined,
        title,
        expectedResult,
        kpi,
        expectedAutonomy,
        saveToLibrary,
        companyId: plan!.companyId,
      }),
    });
    if (res.ok) {
      setSelectedActivityId('');
      setTitle('');
      setExpectedResult('');
      setKpi('');
      setSaveToLibrary(false);
      await loadPlan();
    }
  }

  async function handleDeleteItem(itemId: string) {
    await fetch(`/api/onboarding/${plan!.id}/items?itemId=${itemId}`, { method: 'DELETE' });
    await loadPlan();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Onboarding: {person ? `${person.firstName} ${person.lastName}` : 'Scheda'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Progettazione individuale 30 / 60 / 90 giorni. Tutti i campi restano modificabili.
          </p>
        </div>
        <button
          onClick={() => setShowEvalPreview(!showEvalPreview)}
          className="px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
        >
          <FileText className="w-4 h-4" />
          {showEvalPreview ? 'Nascondi scheda valutazione' : 'Genera scheda valutazione'}
        </button>
      </div>

      {/* Phase Tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        {(['DAYS_30', 'DAYS_60', 'DAYS_90'] as const).map((period) => {
          const ph = plan.phases.find((p) => p.period === period);
          const count = ph?.items.length || 0;
          return (
            <button
              key={period}
              onClick={() => setActivePeriod(period)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                activePeriod === period
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              {PERIOD_LABELS[period]} ({count})
            </button>
          );
        })}
      </div>

      {currentPhase && currentPhase.items.length > 5 && (
        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          Massimo consigliato: 5 attività obiettivo per periodo (limite non bloccante).
        </div>
      )}

      {/* Add Activity Form */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <Plus className="w-4 h-4" /> Aggiungi attività obiettivo ({PERIOD_LABELS[activePeriod]})
          </h2>
          <label className="text-xs text-slate-600 flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={showAllLibrary}
              onChange={(e) => setShowAllLibrary(e.target.checked)}
            />
            Mostra tutta la libreria
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            placeholder="Cerca nella libreria attività..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <select
            value={selectedActivityId}
            onChange={(e) => handleSelectFromLibrary(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="">-- Seleziona dalla libreria (oppure compila sotto) --</option>
            {filteredLibrary.map((a) => (
              <option key={a.id} value={a.id}>
                {a.title}
              </option>
            ))}
          </select>
        </div>

        <form onSubmit={handleAddItem} className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
          <input
            type="text"
            required
            placeholder="Titolo attività *"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <select
            value={expectedAutonomy}
            onChange={(e) => setExpectedAutonomy(Number(e.target.value))}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            {[1, 2, 3, 4, 5].map((lvl) => (
              <option key={lvl} value={lvl}>
                Autonomia attesa: {AUTONOMY_LABELS[lvl]}
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Risultato atteso"
            value={expectedResult}
            onChange={(e) => setExpectedResult(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="text"
            placeholder="Misura / KPI"
            value={kpi}
            onChange={(e) => setKpi(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <div className="sm:col-span-2 flex items-center justify-between">
            {!selectedActivityId ? (
              <label className="text-xs text-slate-600 flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveToLibrary}
                  onChange={(e) => setSaveToLibrary(e.target.checked)}
                />
                Salva attività personalizzata anche nella libreria generale
              </label>
            ) : (
              <span />
            )}
            <button
              type="submit"
              className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800"
            >
              Aggiungi alla scheda
            </button>
          </div>
        </form>
      </div>

      {/* Items List */}
      <div className="space-y-3">
        {currentPhase?.items.length === 0 ? (
          <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-sm text-slate-500">
            Nessuna attività inserita per {PERIOD_LABELS[activePeriod]}. Usa il pannello sopra per selezionare o creare attività.
          </div>
        ) : (
          currentPhase?.items.map((item) => (
            <div key={item.id} className="bg-white p-4 rounded-xl border border-slate-200 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                {item.expectedResult && (
                  <p className="text-xs text-slate-600">Risultato atteso: {item.expectedResult}</p>
                )}
                {item.kpi && <p className="text-xs text-slate-500">KPI: {item.kpi}</p>}
                <div className="flex gap-2 pt-1">
                  <span className="text-[11px] px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                    {AUTONOMY_LABELS[item.expectedAutonomy]}
                  </span>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    Esito: {item.outcome}
                  </span>
                </div>
              </div>
              <button
                onClick={() => handleDeleteItem(item.id)}
                className="p-1.5 text-slate-400 hover:text-red-600 rounded-md"
                title="Rimuovi attività"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>

      {/* Evaluation Sheet Preview */}
      {showEvalPreview && (
        <div className="bg-slate-900 text-slate-100 p-5 rounded-xl space-y-2">
          <h3 className="text-sm font-semibold">
            Anteprima Scheda di Valutazione per Factorial / Factorial One ({PERIOD_LABELS[activePeriod]})
          </h3>
          <pre className="text-xs overflow-x-auto whitespace-pre-wrap text-slate-300">
            {currentPhase?.items
              .map(
                (it, idx) =>
                  `${idx + 1}. ${it.title}\n   - Risultato atteso: ${it.expectedResult || 'N/D'}\n   - KPI: ${it.kpi || 'N/D'}\n   - Autonomia attesa: ${AUTONOMY_LABELS[it.expectedAutonomy]}\n   - Domanda autovalutazione: Come valuti il raggiungimento di "${it.title}" e quali evidenze puoi riportare?\n   - Domanda responsabile: Il collaboratore ha raggiunto il livello di autonomia atteso su "${it.title}"?`
              )
              .join('\n\n') || 'Nessun obiettivo approvato in questa fase.'}
          </pre>
        </div>
      )}
    </div>
  );
}
