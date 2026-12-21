'use client';

import React, { useEffect, useState } from 'react';
import { ClipboardList, Plus, Link as LinkIcon, ShieldCheck } from 'lucide-react';

interface Survey {
  id: string;
  title: string;
  category: string;
  isAnonymous: boolean;
  minResponsesThreshold: number;
  publicToken: string;
  _count: { responses: number };
}

export default function SurveysPage() {
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [companies, setCompanies] = useState<{ id: string; name: string }[]>([]);
  const [companyId, setCompanyId] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Clima aziendale');
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [questionText, setQuestionText] = useState('');
  const [questionType, setQuestionType] = useState<'LIKERT_5' | 'RISPOSTA_APERTA' | 'NPS' | 'SI_NO'>('LIKERT_5');

  async function loadAll() {
    const [sRes, cRes] = await Promise.all([fetch('/api/surveys'), fetch('/api/companies')]);
    if (sRes.ok) setSurveys((await sRes.json()).surveys || []);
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
    const res = await fetch('/api/surveys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        companyId,
        title,
        category,
        isAnonymous,
        questions: [{ text: questionText, type: questionType }],
      }),
    });
    if (res.ok) {
      setTitle('');
      setQuestionText('');
      await loadAll();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Survey e Questionari</h1>
        <p className="text-sm text-slate-500 mt-1">
          Compilabili tramite link condivisibile senza account. Soglia minima anonimato: 5 risposte.
        </p>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200">
        <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
          <Plus className="w-4 h-4" /> Nuova Survey
        </h2>
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
            placeholder="Titolo survey *"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="text"
            required
            placeholder="Categoria (es. Clima aziendale, Onboarding)"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <label className="flex items-center gap-2 text-sm text-slate-700 px-2">
            <input
              type="checkbox"
              checked={isAnonymous}
              onChange={(e) => setIsAnonymous(e.target.checked)}
            />
            Survey anonima (separazione tecnica identità/risposte)
          </label>
          <input
            type="text"
            required
            placeholder="Prima domanda *"
            value={questionText}
            onChange={(e) => setQuestionText(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <select
            value={questionType}
            onChange={(e) => setQuestionType(e.target.value as 'LIKERT_5' | 'RISPOSTA_APERTA' | 'NPS' | 'SI_NO')}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="LIKERT_5">Scala Likert (1-5)</option>
            <option value="RISPOSTA_APERTA">Risposta aperta</option>
            <option value="NPS">NPS (0-10)</option>
            <option value="SI_NO">Sì / No</option>
          </select>
          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800"
            >
              Crea survey e genera link
            </button>
          </div>
        </form>
      </div>

      <div className="space-y-3">
        {surveys.map((s) => (
          <div key={s.id} className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <ClipboardList className="w-4 h-4 text-slate-600 mt-1" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900">{s.title}</h3>
                <p className="text-xs text-slate-500">
                  {s.category} · Risposte: {s._count.responses}
                  {s.isAnonymous && s._count.responses < s.minResponsesThreshold && (
                    <span className="ml-2 text-amber-700">
                      (Dettagli protetti fino a {s.minResponsesThreshold} risposte)
                    </span>
                  )}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {s.isAnonymous && (
                <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" /> Anonima
                </span>
              )}
              <a
                href={`/s/${s.publicToken}`}
                target="_blank"
                rel="noreferrer"
                className="text-xs px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 flex items-center gap-1"
              >
                <LinkIcon className="w-3.5 h-3.5" /> Apri link pubblico
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
