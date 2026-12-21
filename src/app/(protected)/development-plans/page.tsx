'use client';

import React, { useEffect, useState } from 'react';
import { TrendingUp, Plus } from 'lucide-react';

interface Plan {
  id: string;
  title: string;
  period: string;
  status: string;
  person: { firstName: string; lastName: string } | null;
  actions: {
    id: string;
    competencyName: string;
    developmentGoal: string;
    proposedAction: string;
    modality: string;
    status: string;
  }[];
}

const MODALITIES = [
  'Formazione',
  'Training on the job',
  'Affiancamento',
  'Coaching',
  'Mentoring',
  'Autoformazione',
  'Workshop',
  'Project work',
  'Feedback periodico',
  'Assegnazione progressiva di responsabilità',
];

export default function DevelopmentPlansPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [companies, setCompanies] = useState<{ id: string; name: string }[]>([]);
  const [people, setPeople] = useState<{ id: string; companyId: string; firstName: string; lastName: string }[]>([]);

  const [companyId, setCompanyId] = useState('');
  const [personId, setPersonId] = useState('');
  const [title, setTitle] = useState('');
  const [period, setPeriod] = useState('2026');
  const [competencyName, setCompetencyName] = useState('');
  const [developmentGoal, setDevelopmentGoal] = useState('');
  const [proposedAction, setProposedAction] = useState('');
  const [modality, setModality] = useState(MODALITIES[0]);

  async function loadAll() {
    const [pRes, cRes, pplRes] = await Promise.all([
      fetch('/api/development-plans'),
      fetch('/api/companies'),
      fetch('/api/people'),
    ]);
    if (pRes.ok) setPlans((await pRes.json()).plans || []);
    if (cRes.ok) {
      const c = (await cRes.json()).companies || [];
      setCompanies(c);
      if (c.length > 0 && !companyId) setCompanyId(c[0].id);
    }
    if (pplRes.ok) setPeople((await pplRes.json()).people || []);
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredPeople = people.filter((p) => !companyId || p.companyId === companyId);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/development-plans', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        companyId,
        personId,
        title,
        period,
        action: competencyName
          ? { competencyName, developmentGoal, proposedAction, modality }
          : undefined,
      }),
    });
    if (res.ok) {
      setTitle('');
      setCompetencyName('');
      setDevelopmentGoal('');
      setProposedAction('');
      await loadAll();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Piani di Sviluppo Individuali (PDI)</h1>
        <p className="text-sm text-slate-500 mt-1">
          Percorsi personalizzati collegati a Skill Matrix, Gap Analysis e obiettivi di crescita.
        </p>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200">
        <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
          <Plus className="w-4 h-4" /> Nuovo Piano di Sviluppo
        </h2>
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <select
            required
            value={companyId}
            onChange={(e) => {
              setCompanyId(e.target.value);
              setPersonId('');
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="">Azienda *</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            required
            value={personId}
            onChange={(e) => setPersonId(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="">Dipendente *</option>
            {filteredPeople.map((p) => (
              <option key={p.id} value={p.id}>
                {p.firstName} {p.lastName}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            placeholder="Titolo PDI *"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="text"
            placeholder="Competenza da sviluppare"
            value={competencyName}
            onChange={(e) => setCompetencyName(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="text"
            placeholder="Obiettivo di sviluppo"
            value={developmentGoal}
            onChange={(e) => setDevelopmentGoal(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <select
            value={modality}
            onChange={(e) => setModality(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            {MODALITIES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Azione proposta"
            value={proposedAction}
            onChange={(e) => setProposedAction(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm sm:col-span-2"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800"
          >
            Crea PDI
          </button>
        </form>
      </div>

      <div className="space-y-3">
        {plans.length === 0 ? (
          <p className="text-sm text-slate-500">Nessun PDI creato.</p>
        ) : (
          plans.map((p) => (
            <div key={p.id} className="bg-white p-5 rounded-xl border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-slate-600" />
                  <h3 className="text-sm font-semibold text-slate-900">
                    {p.title} — {p.person ? `${p.person.firstName} ${p.person.lastName}` : ''}
                  </h3>
                </div>
                <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                  {p.period} · {p.status}
                </span>
              </div>
              {p.actions.map((a) => (
                <div key={a.id} className="text-xs p-2.5 rounded bg-slate-50 border border-slate-100">
                  <strong>{a.competencyName}</strong> ({a.modality}): {a.developmentGoal} —{' '}
                  <span className="text-slate-600">{a.proposedAction}</span>
                </div>
              ))}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
