'use client';

import React, { useEffect, useState } from 'react';
import { ClipboardList, Plus, Link as LinkIcon, ShieldCheck, BarChart2, X, Copy, Check } from 'lucide-react';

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
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [viewingSurvey, setViewingSurvey] = useState<{
    title: string;
    locked: boolean;
    questions: { id: string; text: string }[];
    responses: { id: string; submittedAt: string; answers: Record<string, string | string[]> }[];
  } | null>(null);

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

  async function handleViewResponses(survey: Survey) {
    const res = await fetch(`/api/surveys/${survey.id}/responses`);
    if (res.ok) {
      const data = await res.json();
      setViewingSurvey({ title: survey.title, ...data });
    }
  }

  function handleCopyLink(token: string) {
    const url = `${window.location.origin}/s/${token}`;
    navigator.clipboard.writeText(url);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2000);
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
              <button
                onClick={() => handleViewResponses(s)}
                className="text-xs px-3 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-slate-800 flex items-center gap-1"
              >
                <BarChart2 className="w-3.5 h-3.5" /> Vedi risposte
              </button>
              <button
                onClick={() => handleCopyLink(s.publicToken)}
                className="text-xs px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 flex items-center gap-1"
              >
                {copiedToken === s.publicToken ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" /> Link copiato!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copia link
                  </>
                )}
              </button>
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

      {viewingSurvey && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full max-h-[85vh] flex flex-col">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                Risposte: {viewingSurvey.title}
              </h3>
              <button onClick={() => setViewingSurvey(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4">
              {viewingSurvey.locked ? (
                <p className="text-sm text-amber-700">
                  I dettagli sono protetti fino al raggiungimento di 5 risposte per garantire l&apos;anonimato.
                </p>
              ) : viewingSurvey.responses.length === 0 ? (
                <p className="text-sm text-slate-500">Nessuna risposta ancora ricevuta.</p>
              ) : (
                viewingSurvey.responses.map((r, idx) => (
                  <div key={r.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <p className="text-xs font-semibold text-slate-500">
                      Risposta #{idx + 1} · {new Date(r.submittedAt).toLocaleString('it-IT')}
                    </p>
                    {viewingSurvey.questions.map((q) => {
                      const ans = r.answers[q.id];
                      const formatted = Array.isArray(ans) ? ans.join(', ') : ans || '—';
                      async function handleViewResponses(survey: Survey) {
    const res = await fetch(`/api/surveys/${survey.id}/responses`);
    if (res.ok) {
      const data = await res.json();
      setViewingSurvey({ title: survey.title, ...data });
    }
  }

  function handleCopyLink(token: string) {
    const url = `${window.location.origin}/s/${token}`;
    navigator.clipboard.writeText(url);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2000);
  }

  return (
                        <div key={q.id} className="text-xs">
                          <span className="font-medium text-slate-800">{q.text}: </span>
                          <span className="text-slate-600">{formatted}</span>
                        </div>
                      );
                    })}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
