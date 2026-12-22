'use client';

import React, { useEffect, useState } from 'react';
import { UserPlus, Trash2, Pencil, X } from 'lucide-react';

interface Company {
  id: string;
  name: string;
}

interface Person {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  roleTitle: string | null;
  seniority: string | null;
  managerName: string | null;
  company: { id: string; name: string };
}

export default function PeoplePage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [filterCompanyId, setFilterCompanyId] = useState('');
  const [loading, setLoading] = useState(true);

  const [companyId, setCompanyId] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [seniority, setSeniority] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [editingPerson, setEditingPerson] = useState<Person | null>(null);

  async function loadData(selectedCompanyId = filterCompanyId) {
    setLoading(true);
    const [compRes, pplRes] = await Promise.all([
      fetch('/api/companies'),
      fetch(selectedCompanyId ? `/api/people?companyId=${selectedCompanyId}` : '/api/people'),
    ]);
    if (compRes.ok) {
      const cData = await compRes.json();
      setCompanies(cData.companies || []);
      if (!companyId && cData.companies?.length > 0) {
        setCompanyId(cData.companies[0].id);
      }
    }
    if (pplRes.ok) {
      const pData = await pplRes.json();
      setPeople(pData.people || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterCompanyId]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await fetch('/api/people', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyId,
          firstName,
          lastName,
          email,
          roleTitle: roleTitle || undefined,
          seniority: seniority || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Errore durante il salvataggio');
        return;
      }
      setFirstName('');
      setLastName('');
      setEmail('');
      setRoleTitle('');
      setSeniority('');
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string, fullName: string) {
    if (!confirm(`Confermi l'eliminazione definitiva di ${fullName}?`)) return;
    const res = await fetch(`/api/people?id=${id}`, { method: 'DELETE' });
    if (res.ok) {
      await loadData();
    }
  }

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!editingPerson) return;
    const res = await fetch('/api/people', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...editingPerson,
        companyId: editingPerson.company.id,
      }),
    });
    if (res.ok) {
      setEditingPerson(null);
      await loadData();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Anagrafica Persone</h1>
          <p className="text-sm text-slate-500 mt-1">
            Gestione anagrafica collegata a onboarding, Skill Matrix e piani di sviluppo.
          </p>
        </div>
        <select
          value={filterCompanyId}
          onChange={(e) => setFilterCompanyId(e.target.value)}
          className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
        >
          <option value="">Tutte le aziende</option>
          {companies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200">
        <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
          <UserPlus className="w-4 h-4" /> Inserisci Persona
        </h2>
        {error && (
          <div className="mb-3 p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <select
            required
            value={companyId}
            onChange={(e) => setCompanyId(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="">Seleziona azienda *</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            placeholder="Nome *"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="text"
            required
            placeholder="Cognome *"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="email"
            required
            placeholder="Email aziendale *"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="text"
            placeholder="Ruolo professionale"
            value={roleTitle}
            onChange={(e) => setRoleTitle(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <select
            value={seniority}
            onChange={(e) => setSeniority(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="">Seniority (opzionale)</option>
            <option value="JUNIOR">Junior</option>
            <option value="MIDDLE">Middle</option>
            <option value="SENIOR">Senior</option>
          </select>
          <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 disabled:opacity-50"
            >
              {saving ? 'Salvataggio...' : 'Aggiungi persona'}
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3 font-medium">Nome e Cognome</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Azienda</th>
                <th className="px-4 py-3 font-medium">Ruolo</th>
                <th className="px-4 py-3 font-medium">Seniority</th>
                <th className="px-4 py-3 font-medium text-right">Azioni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                    Caricamento anagrafica...
                  </td>
                </tr>
              ) : people.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                    Nessuna persona trovata.
                  </td>
                </tr>
              ) : (
                people.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {p.firstName} {p.lastName}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{p.email}</td>
                    <td className="px-4 py-3 text-slate-600">{p.company.name}</td>
                    <td className="px-4 py-3 text-slate-600">{p.roleTitle || '—'}</td>
                    <td className="px-4 py-3">
                      <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {p.seniority || 'N/D'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-1">
                      <button
                        onClick={() => setEditingPerson(p)}
                        className="p-1.5 text-slate-400 hover:text-slate-900 rounded-md"
                        title="Modifica profilo"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(p.id, `${p.firstName} ${p.lastName}`)}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-md"
                        title="Elimina persona"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editingPerson && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">Modifica Profilo</h3>
              <button
                onClick={() => setEditingPerson(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleUpdate} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                required
                value={editingPerson.company.id}
                onChange={(e) => {
                  const selected = companies.find((c) => c.id === e.target.value);
                  if (selected) {
                    setEditingPerson({ ...editingPerson, company: selected });
                  }
                }}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm sm:col-span-2"
              >
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    Azienda: {c.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="Nome"
                value={editingPerson.firstName}
                onChange={(e) => setEditingPerson({ ...editingPerson, firstName: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <input
                type="text"
                required
                placeholder="Cognome"
                value={editingPerson.lastName}
                onChange={(e) => setEditingPerson({ ...editingPerson, lastName: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <input
                type="email"
                required
                placeholder="Email"
                value={editingPerson.email}
                onChange={(e) => setEditingPerson({ ...editingPerson, email: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm sm:col-span-2"
              />
              <input
                type="text"
                placeholder="Ruolo professionale"
                value={editingPerson.roleTitle || ''}
                onChange={(e) => setEditingPerson({ ...editingPerson, roleTitle: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <select
                value={editingPerson.seniority || ''}
                onChange={(e) => setEditingPerson({ ...editingPerson, seniority: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              >
                <option value="">Seniority</option>
                <option value="JUNIOR">Junior</option>
                <option value="MIDDLE">Middle</option>
                <option value="SENIOR">Senior</option>
              </select>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPerson(null)}
                  className="px-4 py-2 border border-slate-300 text-sm rounded-lg"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800"
                >
                  Salva modifiche
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
