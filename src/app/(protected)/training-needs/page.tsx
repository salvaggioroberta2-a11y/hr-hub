'use client';

import React, { useEffect, useState } from 'react';
import { GraduationCap, Plus } from 'lucide-react';

interface Need {
  id: string;
  trainingArea: string;
  competencyName: string | null;
  targetAudience: string;
  identifiedNeed: string;
  priority: string;
  status: string;
}

export default function TrainingNeedsPage() {
  const [needs, setNeeds] = useState<Need[]>([]);
  const [companies, setCompanies] = useState<{ id: string; name: string }[]>([]);
  const [companyId, setCompanyId] = useState('');
  const [trainingArea, setTrainingArea] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [identifiedNeed, setIdentifiedNeed] = useState('');
  const [priority, setPriority] = useState('MEDIA');

  async function loadAll() {
    const [nRes, cRes] = await Promise.all([fetch('/api/training-needs'), fetch('/api/companies')]);
    if (nRes.ok) setNeeds((await nRes.json()).needs || []);
    if (cRes.ok) {
      const c = (await cRes.json()).companies || [];
      setCompanies(c);
      if (c.length > 0 && !companyId) setCompanyId(c[0].id);
    }
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/training-needs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ companyId, trainingArea, targetAudience, identifiedNeed, priority }),
    });
    if (res.ok) {
      setTrainingArea('');
      setTargetAudience('');
      setIdentifiedNeed('');
      await loadAll();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Fabbisogni Formativi</h1>
        <p className="text-sm text-slate-500 mt-1">
          Rilevazione e analisi dei fabbisogni formativi per costruire il piano formativo aziendale.
        </p>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200">
        <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
          <Plus className="w-4 h-4" /> Rileva Fabbisogno Formativo
        </h2>
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <select
            required
            value={companyId}
            onChange={(e) => setCompanyId(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="">Azienda *</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            placeholder="Area formativa *"
            value={trainingArea}
            onChange={(e) => setTrainingArea(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="text"
            required
            placeholder="Destinatari *"
            value={targetAudience}
            onChange={(e) => setTargetAudience(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="text"
            required
            placeholder="Esigenza rilevata *"
            value={identifiedNeed}
            onChange={(e) => setIdentifiedNeed(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm sm:col-span-2"
          />
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="ALTA">Priorità Alta</option>
            <option value="MEDIA">Priorità Media</option>
            <option value="BASSA">Priorità Bassa</option>
          </select>
          <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800"
            >
              Aggiungi fabbisogno
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
        {needs.length === 0 ? (
          <p className="p-6 text-sm text-slate-500 text-center">Nessun fabbisogno rilevato.</p>
        ) : (
          needs.map((n) => (
            <div key={n.id} className="p-4 flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <GraduationCap className="w-4 h-4 text-slate-600 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {n.trainingArea} — {n.targetAudience}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">{n.identifiedNeed}</p>
                </div>
              </div>
              <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                {n.priority} · {n.status}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
