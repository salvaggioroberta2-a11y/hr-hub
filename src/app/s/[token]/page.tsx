'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';

interface Question {
  id: string;
  text: string;
  type: string;
}

export default function PublicSurveyPage() {
  const params = useParams<{ token: string }>();
  const [survey, setSurvey] = useState<{ title: string; description: string | null; isAnonymous: boolean; questions: Question[] } | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`/api/public/surveys/${params.token}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setSurvey(d.survey))
      .catch(() => setError('Survey non disponibile o link scaduto.'));
  }, [params.token]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/public/surveys/${params.token}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers }),
    });
    if (res.ok) setSubmitted(true);
  }

  if (error) return <div className="min-h-screen flex items-center justify-center p-4 text-sm text-red-600">{error}</div>;
  if (!survey) return <div className="min-h-screen flex items-center justify-center p-4 text-sm text-slate-500">Caricamento...</div>;
  if (submitted) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white p-8 rounded-2xl border border-slate-200 text-center space-y-2">
          <h1 className="text-lg font-semibold text-slate-900">Grazie per aver partecipato!</h1>
          <p className="text-sm text-slate-500">Le tue risposte sono state registrate correttamente.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="max-w-2xl mx-auto bg-white p-8 rounded-2xl border border-slate-200 space-y-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{survey.title}</h1>
          {survey.isAnonymous && (
            <p className="text-xs text-emerald-700 mt-1">
              Questionario anonimo: nessuna informazione personale viene associata alle risposte.
            </p>
          )}
        </div>
        <form onSubmit={handleSubmit} className="space-y-5">
          {survey.questions.map((q, idx) => (
            <div key={q.id} className="space-y-2">
              <label className="block text-sm font-medium text-slate-800">
                {idx + 1}. {q.text}
              </label>
              {q.type === 'RISPOSTA_APERTA' ? (
                <textarea
                  required
                  rows={3}
                  onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              ) : q.type === 'SI_NO' ? (
                <select
                  required
                  onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                >
                  <option value="">Seleziona...</option>
                  <option value="Sì">Sì</option>
                  <option value="No">No</option>
                </select>
              ) : (
                <select
                  required
                  onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                >
                  <option value="">Seleziona punteggio...</option>
                  {(q.type === 'NPS' ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] : [1, 2, 3, 4, 5]).map((n) => (
                    <option key={n} value={String(n)}>
                      {n}
                    </option>
                  ))}
                </select>
              )}
            </div>
          ))}
          <button
            type="submit"
            className="w-full py-2.5 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800"
          >
            Invia risposte
          </button>
        </form>
      </div>
    </div>
  );
}
