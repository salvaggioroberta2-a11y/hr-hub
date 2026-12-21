'use client';

import React, { useEffect, useState } from 'react';
import { Building2, Plus } from 'lucide-react';

interface Company {
  id: string;
  name: string;
  legalName: string | null;
  primaryColor: string;
  secondaryColor: string;
  aiEnabled: boolean;
  _count: { people: number; departments: number; locations: number };
}

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [legalName, setLegalName] = useState('');
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);

  async function loadCompanies() {
    setLoading(true);
    const res = await fetch('/api/companies');
    if (res.ok) {
      const data = await res.json();
      setCompanies(data.companies || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadCompanies();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setCreating(true);
    try {
      const res = await fetch('/api/companies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, legalName }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Errore durante la creazione');
        return;
      }
      setName('');
      setLegalName('');
      await loadCompanies();
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Aziende</h1>
        <p className="text-sm text-slate-500 mt-1">
          Gestione multiaziendale con separazione dei dati e branding configurabile.
        </p>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200">
        <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
          <Plus className="w-4 h-4" /> Nuova Azienda
        </h2>
        {error && (
          <div className="mb-3 p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            placeholder="Nome azienda *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="text"
            placeholder="Ragione sociale"
            value={legalName}
            onChange={(e) => setLegalName(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <button
            type="submit"
            disabled={creating}
            className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 disabled:opacity-50"
          >
            {creating ? 'Salvataggio...' : 'Aggiungi azienda'}
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <p className="text-sm text-slate-500">Caricamento aziende...</p>
        ) : (
          companies.map((c) => (
            <div key={c.id} className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-white"
                    style={{ backgroundColor: c.primaryColor }}
                  >
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">{c.name}</h3>
                    <p className="text-xs text-slate-500">{c.legalName || c.name}</p>
                  </div>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                <span>Persone: {c._count.people}</span>
                <span>Dipartimenti: {c._count.departments}</span>
                <span>Sedi: {c._count.locations}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
