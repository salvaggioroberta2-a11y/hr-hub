'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Target } from 'lucide-react';

interface Activity {
  id: string;
  title: string;
  expectedResult: string | null;
  kpi: string | null;
  targetValue: string | null;
  suggestedPeriod: string | null;
  suggestedAutonomy: number | null;
}

export default function ActivitiesPage() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [expectedResult, setExpectedResult] = useState('');
  const [kpi, setKpi] = useState('');
  const [suggestedPeriod, setSuggestedPeriod] = useState('DAYS_30');
  const [saving, setSaving] = useState(false);

  async function loadActivities() {
    setLoading(true);
    const res = await fetch('/api/activities');
    if (res.ok) {
      const data = await res.json();
      setActivities(data.activities || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadActivities();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/activities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, expectedResult, kpi, suggestedPeriod }),
      });
      if (res.ok) {
        setTitle('');
        setExpectedResult('');
        setKpi('');
        await loadActivities();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Libreria Attività e Obiettivi</h1>
        <p className="text-sm text-slate-500 mt-1">
          Catalogo riutilizzabile di attività, risultati attesi e KPI per Onboarding e sviluppo.
        </p>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200">
        <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
          <Plus className="w-4 h-4" /> Nuova Attività Obiettivo
        </h2>
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            placeholder="Titolo attività *"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <select
            value={suggestedPeriod}
            onChange={(e) => setSuggestedPeriod(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="DAYS_30">Primi 30 giorni</option>
            <option value="DAYS_60">31–60 giorni</option>
            <option value="DAYS_90">61–90 giorni</option>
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
          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 disabled:opacity-50"
            >
              {saving ? 'Salvataggio...' : 'Aggiungi attività'}
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
        {loading ? (
          <p className="p-5 text-sm text-slate-500">Caricamento attività...</p>
        ) : activities.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">Nessuna attività presente in libreria.</p>
        ) : (
          activities.map((a) => (
            <div key={a.id} className="p-4 flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <Target className="w-4 h-4 text-slate-600 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-slate-900">{a.title}</p>
                  {a.expectedResult && (
                    <p className="text-xs text-slate-600 mt-0.5">Risultato: {a.expectedResult}</p>
                  )}
                  {a.kpi && <p className="text-xs text-slate-500 mt-0.5">KPI: {a.kpi}</p>}
                </div>
              </div>
              {a.suggestedPeriod && (
                <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 shrink-0">
                  {a.suggestedPeriod.replace('DAYS_', '')} gg
                </span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
