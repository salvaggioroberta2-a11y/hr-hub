'use client';

import React, { useEffect, useState } from 'react';
import { FolderOpen, Plus } from 'lucide-react';

interface Resource {
  id: string;
  title: string;
  category: string | null;
  urlOrPath: string;
  version: string;
}

export default function ResourcesPage() {
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [urlOrPath, setUrlOrPath] = useState('');
  const [saving, setSaving] = useState(false);

  async function loadResources() {
    setLoading(true);
    const res = await fetch('/api/resources');
    if (res.ok) {
      const data = await res.json();
      setResources(data.resources || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadResources();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/resources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, category, urlOrPath }),
      });
      if (res.ok) {
        setTitle('');
        setCategory('');
        setUrlOrPath('');
        await loadResources();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Risorse e Procedure</h1>
        <p className="text-sm text-slate-500 mt-1">
          Repository documentale di procedure, manuali e risorse formative.
        </p>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200">
        <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
          <Plus className="w-4 h-4" /> Nuova Risorsa
        </h2>
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            placeholder="Titolo risorsa *"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="text"
            placeholder="Categoria (es. Procedura, Manuale)"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="text"
            required
            placeholder="URL o percorso documentale *"
            value={urlOrPath}
            onChange={(e) => setUrlOrPath(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <div className="sm:col-span-3 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 disabled:opacity-50"
            >
              {saving ? 'Salvataggio...' : 'Aggiungi risorsa'}
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
        {loading ? (
          <p className="p-5 text-sm text-slate-500">Caricamento risorse...</p>
        ) : resources.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">Nessuna risorsa presente.</p>
        ) : (
          resources.map((r) => (
            <div key={r.id} className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <FolderOpen className="w-4 h-4 text-slate-600" />
                <div>
                  <p className="text-sm font-medium text-slate-900">{r.title}</p>
                  <p className="text-xs text-slate-500">{r.urlOrPath}</p>
                </div>
              </div>
              <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                v{r.version}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
