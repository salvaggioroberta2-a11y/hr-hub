'use client';

import React, { useEffect, useState } from 'react';
import { Sparkles, Check, X } from 'lucide-react';

interface Draft {
  id: string;
  module: string;
  prompt: string;
  content: string;
  status: string;
}

const MODULES = [
  'ONBOARDING',
  'SKILL_MATRIX',
  'COMPETENCY',
  'ROLE',
  'PDI',
  'SURVEY',
  'FEEDBACK',
];

export default function AiAssistantPage() {
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [moduleName, setModuleName] = useState('ONBOARDING');
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);

  async function loadDrafts() {
    const res = await fetch('/api/ai/drafts');
    if (res.ok) setDrafts((await res.json()).drafts || []);
  }

  useEffect(() => {
    loadDrafts();
  }, []);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/ai/drafts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ module: moduleName, prompt }),
      });
      if (res.ok) {
        setPrompt('');
        await loadDrafts();
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleDecision(id: string, status: 'APPROVATO' | 'RIFIUTATO') {
    await fetch('/api/ai/drafts', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    await loadDrafts();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Assistente AI Interno</h1>
        <p className="text-sm text-slate-500 mt-1">
          Le proposte vengono generate in un&apos;area bozze separata e richiedono validazione umana esplicita.
        </p>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200">
        <form onSubmit={handleGenerate} className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <select
              value={moduleName}
              onChange={(e) => setModuleName(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            >
              {MODULES.map((m) => (
                <option key={m} value={m}>
                  Modulo: {m}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Descrivi cosa vuoi proporre (es. Obiettivi 30gg per Segreteria)..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              {loading ? 'Generazione...' : 'Suggerisci'}
            </button>
          </div>
        </form>
      </div>

      <div className="space-y-3">
        {drafts.map((d) => (
          <div key={d.id} className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                {d.module}
              </span>
              <span
                className={`text-xs font-medium px-2 py-0.5 rounded ${
                  d.status === 'APPROVATO'
                    ? 'bg-emerald-50 text-emerald-700'
                    : d.status === 'RIFIUTATO'
                    ? 'bg-red-50 text-red-700'
                    : 'bg-amber-50 text-amber-700'
                }`}
              >
                {d.status}
              </span>
            </div>
            <pre className="text-xs whitespace-pre-wrap text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-100">
              {d.content}
            </pre>
            {d.status === 'BOZZA' && (
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => handleDecision(d.id, 'RIFIUTATO')}
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-700 hover:bg-red-50 flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" /> Rifiuta
                </button>
                <button
                  onClick={() => handleDecision(d.id, 'APPROVATO')}
                  className="px-3 py-1.5 text-xs bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" /> Approva
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
