'use client';

import React, { useEffect, useState } from 'react';
import { Award, ChevronDown, ChevronUp, Plus } from 'lucide-react';

interface CompetencyLevel {
  id: string;
  level: number;
  label: string;
  behavioralExpectation: string;
}

interface Competency {
  id: string;
  name: string;
  category: string;
  area: string | null;
  definition: string | null;
  levels: CompetencyLevel[];
}

const CATEGORIES = [
  'HARD',
  'SOFT',
  'ORGANIZZATIVA',
  'DIGITALE',
  'MANAGERIALE',
  'TRASVERSALE',
];

export default function CompetenciesPage() {
  const [competencies, setCompetencies] = useState<Competency[]>([]);
  const [filterCat, setFilterCat] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('HARD');
  const [area, setArea] = useState('');
  const [definition, setDefinition] = useState('');
  const [saving, setSaving] = useState(false);

  async function loadCompetencies() {
    setLoading(true);
    const url = filterCat ? `/api/competencies?category=${filterCat}` : '/api/competencies';
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      setCompetencies(data.competencies || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadCompetencies();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterCat]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/competencies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, category, area, definition }),
      });
      if (res.ok) {
        setName('');
        setArea('');
        setDefinition('');
        await loadCompetencies();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Libreria Centralizzata Competenze</h1>
          <p className="text-sm text-slate-500 mt-1">
            Catalogo unico con scala comune a 5 livelli di padronanza e aspettative comportamentali.
          </p>
        </div>
        <select
          value={filterCat}
          onChange={(e) => setFilterCat(e.target.value)}
          className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
        >
          <option value="">Tutte le categorie</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200">
        <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
          <Plus className="w-4 h-4" /> Nuova Competenza (genera i 5 livelli standard)
        </h2>
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            placeholder="Nome competenza *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Area (es. Montaggio video, Segreteria)"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="text"
            placeholder="Definizione"
            value={definition}
            onChange={(e) => setDefinition(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 disabled:opacity-50"
            >
              {saving ? 'Salvataggio...' : 'Aggiungi competenza'}
            </button>
          </div>
        </form>
      </div>

      <div className="space-y-3">
        {loading ? (
          <p className="text-sm text-slate-500">Caricamento competenze...</p>
        ) : competencies.length === 0 ? (
          <p className="text-sm text-slate-500">Nessuna competenza in libreria.</p>
        ) : (
          competencies.map((comp) => {
            const expanded = expandedId === comp.id;
            return (
              <div key={comp.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <button
                  onClick={() => setExpandedId(expanded ? null : comp.id)}
                  className="w-full p-4 flex items-center justify-between text-left hover:bg-slate-50/70"
                >
                  <div className="flex items-center gap-3">
                    <Award className="w-4 h-4 text-slate-600 shrink-0" />
                    <div>
                      <span className="text-sm font-semibold text-slate-900">{comp.name}</span>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {comp.category}
                        </span>
                        {comp.area && <span className="text-xs text-slate-500">{comp.area}</span>}
                      </div>
                    </div>
                  </div>
                  {expanded ? (
                    <ChevronUp className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </button>
                {expanded && (
                  <div className="px-4 pb-4 pt-2 border-t border-slate-100 space-y-2 bg-slate-50/50">
                    {comp.definition && (
                      <p className="text-xs text-slate-600 mb-2">{comp.definition}</p>
                    )}
                    <div className="grid grid-cols-1 gap-1.5">
                      {comp.levels.map((lvl) => (
                        <div
                          key={lvl.id}
                          className="text-xs p-2 rounded bg-white border border-slate-200 flex gap-2"
                        >
                          <span className="font-semibold text-slate-900 shrink-0">
                            Liv. {lvl.level} ({lvl.label}):
                          </span>
                          <span className="text-slate-600">{lvl.behavioralExpectation}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
