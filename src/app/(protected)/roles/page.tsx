'use client';

import React, { useEffect, useState } from 'react';
import { Briefcase, Plus } from 'lucide-react';

interface Role {
  id: string;
  name: string;
  department: string | null;
  description: string | null;
  tools: string | null;
  _count: { competencySuggestions: number; activities: number };
}

export default function RolesPage() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [department, setDepartment] = useState('');
  const [description, setDescription] = useState('');
  const [tools, setTools] = useState('');
  const [saving, setSaving] = useState(false);

  async function loadRoles() {
    setLoading(true);
    const res = await fetch('/api/roles');
    if (res.ok) {
      const data = await res.json();
      setRoles(data.roles || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadRoles();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/roles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, department, description, tools }),
      });
      if (res.ok) {
        setName('');
        setDepartment('');
        setDescription('');
        setTools('');
        await loadRoles();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Libreria Ruoli Professionali</h1>
        <p className="text-sm text-slate-500 mt-1">
          Sistema di classificazione e filtro intelligente. Non genera mai schede individuali precompilate.
        </p>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200">
        <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
          <Plus className="w-4 h-4" /> Nuovo Ruolo
        </h2>
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            placeholder="Denominazione ruolo *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="text"
            placeholder="Dipartimento"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="text"
            placeholder="Strumenti utilizzati"
            value={tools}
            onChange={(e) => setTools(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="text"
            placeholder="Descrizione sintetica"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 disabled:opacity-50"
            >
              {saving ? 'Salvataggio...' : 'Aggiungi ruolo'}
            </button>
          </div>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {loading ? (
          <p className="text-sm text-slate-500">Caricamento ruoli...</p>
        ) : roles.length === 0 ? (
          <p className="text-sm text-slate-500">Nessun ruolo in libreria.</p>
        ) : (
          roles.map((r) => (
            <div key={r.id} className="bg-white p-5 rounded-xl border border-slate-200 space-y-2">
              <div className="flex items-center gap-2.5">
                <Briefcase className="w-4 h-4 text-slate-600" />
                <h3 className="text-sm font-semibold text-slate-900">{r.name}</h3>
              </div>
              {r.department && <p className="text-xs text-slate-500">Dipartimento: {r.department}</p>}
              {r.description && <p className="text-xs text-slate-600">{r.description}</p>}
              <div className="pt-2 border-t border-slate-100 flex gap-4 text-xs text-slate-500">
                <span>Attività collegate: {r._count.activities}</span>
                <span>Competenze suggerite: {r._count.competencySuggestions}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
