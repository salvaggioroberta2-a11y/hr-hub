'use client';

import React, { useEffect, useState } from 'react';
import { Share2, Copy, RefreshCw, Check } from 'lucide-react';

const PACKS = [
  { id: 'ONBOARDING', label: 'A. Onboarding Pack' },
  { id: 'PERFORMANCE_REVIEW', label: 'B. Performance Review Pack' },
  { id: 'COMPETENCY', label: 'C. Competency Pack' },
  { id: 'SKILL_MATRIX', label: 'D. Skill Matrix Pack' },
  { id: 'FEEDBACK', label: 'E. Feedback Pack' },
  { id: 'DEVELOPMENT_PLAN', label: 'F. Development Plan Pack' },
];

export default function ExportCenterPage() {
  const [companies, setCompanies] = useState<{ id: string; name: string }[]>([]);
  const [people, setPeople] = useState<{ id: string; companyId: string; firstName: string; lastName: string }[]>([]);
  const [companyId, setCompanyId] = useState('');
  const [personId, setPersonId] = useState('');
  const [packType, setPackType] = useState('ONBOARDING');
  const [result, setResult] = useState<{ prompt: string; markdown: string; json: unknown } | null>(null);
  const [copied, setCopied] = useState(false);
  const [factorialApiKey, setFactorialApiKey] = useState('');
  const [syncMsg, setSyncMsg] = useState('');

  useEffect(() => {
    Promise.all([fetch('/api/companies'), fetch('/api/people')])
      .then(async ([cRes, pRes]) => {
        if (cRes.ok) {
          const c = (await cRes.json()).companies || [];
          setCompanies(c);
          if (c.length > 0) setCompanyId(c[0].id);
        }
        if (pRes.ok) {
          setPeople((await pRes.json()).people || []);
        }
      });
  }, []);

  const filteredPeople = people.filter((p) => !companyId || p.companyId === companyId);

  async function handleGeneratePack() {
    const res = await fetch('/api/export/pack', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ packType, companyId, personId: personId || undefined }),
    });
    if (res.ok) setResult(await res.json());
  }

  async function handleFactorial(action: 'test' | 'import') {
    setSyncMsg(action === 'import' ? 'Importazione dipendenti in corso...' : 'Verifica connessione in corso...');
    const res = await fetch('/api/factorial/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ companyId, apiKey: factorialApiKey || undefined, action }),
    });
    const data = await res.json();
    if (!res.ok) {
      setSyncMsg(`Errore: ${data.error}`);
    } else if (action === 'import') {
      setSyncMsg(`Importazione completata: ${data.importedCount} dipendenti salvati in Persone.`);
    } else {
      setSyncMsg(`Connessione OK (${data.employeesCount} dipendenti letti da Factorial).`);
    }
  }

  function handleCopyPrompt() {
    if (!result) return;
    navigator.clipboard.writeText(result.prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Export & Integration Center</h1>
        <p className="text-sm text-slate-500 mt-1">
          Factorial One Export Pack, Generatore di Prompt e Integrazione API Factorial.
        </p>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
          <Share2 className="w-4 h-4" /> Genera Factorial One Export Pack & Prompt
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={companyId}
            onChange={(e) => {
              setCompanyId(e.target.value);
              setPersonId('');
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={personId}
            onChange={(e) => setPersonId(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="">Intera azienda (aggregato)</option>
            {filteredPeople.map((p) => (
              <option key={p.id} value={p.id}>
                {p.firstName} {p.lastName}
              </option>
            ))}
          </select>
          <select
            value={packType}
            onChange={(e) => setPackType(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            {PACKS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          <button
            onClick={handleGeneratePack}
            className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800"
          >
            Genera Pack & Prompt
          </button>
        </div>

        {result && (
          <div className="space-y-4 pt-3 border-t border-slate-100">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <h3 className="text-xs font-semibold uppercase text-slate-500">
                  Prompt contestualizzato per Factorial One
                </h3>
                <button
                  onClick={handleCopyPrompt}
                  className="text-xs px-2.5 py-1 rounded border border-slate-300 flex items-center gap-1 hover:bg-slate-50"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copiato' : 'Copia prompt'}
                </button>
              </div>
              <pre className="text-xs p-3 rounded-lg bg-slate-900 text-slate-100 whitespace-pre-wrap">
                {result.prompt}
              </pre>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <h3 className="text-xs font-semibold uppercase text-slate-500 mb-1.5">Markdown AI-Ready</h3>
                <pre className="text-xs p-3 rounded-lg bg-slate-50 border border-slate-200 whitespace-pre-wrap">
                  {result.markdown}
                </pre>
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase text-slate-500 mb-1.5">JSON Strutturato (v2.0)</h3>
                <pre className="text-xs p-3 rounded-lg bg-slate-50 border border-slate-200 overflow-x-auto">
                  {JSON.stringify(result.json, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
          <RefreshCw className="w-4 h-4" /> Integrazione API Factorial (Dipendenti)
        </h2>
        <p className="text-xs text-slate-500">
          Verifica la connessione reale verso <code>https://api.factorialhr.com/api/v1/employees</code>.
        </p>
        <div className="space-y-3">
          <input
            type="password"
            placeholder="Incolla qui la API Key di Factorial (viene salvata lato server per l'azienda selezionata)"
            value={factorialApiKey}
            onChange={(e) => setFactorialApiKey(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => handleFactorial('test')}
              className="px-4 py-2 border border-slate-300 text-sm font-medium rounded-lg hover:bg-slate-50"
            >
              Test connessione Factorial
            </button>
            <button
              onClick={() => handleFactorial('import')}
              className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800"
            >
              Importa dipendenti da Factorial
            </button>
            {syncMsg && <span className="text-xs text-slate-700">{syncMsg}</span>}
          </div>
        </div>
      </div>
    </div>
  );
}
