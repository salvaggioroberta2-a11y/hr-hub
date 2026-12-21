'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Plus, Trash2 } from 'lucide-react';

interface MatrixItem {
  id: string;
  requiredLevel: number;
  currentLevel: number | null;
  evaluationState: string;
  evidences: string | null;
  developmentActions: string | null;
  competency: {
    id: string;
    name: string;
    category: string;
    area: string | null;
  } | null;
}

interface CompetencyOption {
  id: string;
  name: string;
  category: string;
  area: string | null;
}

export default function SkillMatrixDetailPage() {
  const params = useParams<{ id: string }>();
  const [matrix, setMatrix] = useState<{ id: string; referencePeriod: string; items: MatrixItem[] } | null>(null);
  const [person, setPerson] = useState<{ firstName: string; lastName: string } | null>(null);
  const [library, setLibrary] = useState<CompetencyOption[]>([]);
  const [selectedCompId, setSelectedCompId] = useState('');
  const [requiredLevel, setRequiredLevel] = useState(3);

  async function loadData() {
    const [mRes, cRes] = await Promise.all([
      fetch(`/api/skill-matrix/${params.id}`),
      fetch('/api/competencies'),
    ]);
    if (mRes.ok) {
      const data = await mRes.json();
      setMatrix(data.matrix);
      setPerson(data.person);
    }
    if (cRes.ok) {
      setLibrary((await cRes.json()).competencies || []);
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  if (!matrix) return <p className="text-sm text-slate-500">Caricamento Skill Matrix...</p>;

  async function handleAddCompetency(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCompId) return;
    const res = await fetch(`/api/skill-matrix/${matrix!.id}/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ competencyId: selectedCompId, requiredLevel }),
    });
    if (res.ok) {
      setSelectedCompId('');
      await loadData();
    }
  }

  async function handleUpdateLevel(itemId: string, currentLevelStr: string) {
    const currentLevel = currentLevelStr === '' ? null : Number(currentLevelStr);
    await fetch(`/api/skill-matrix/${matrix!.id}/items`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itemId,
        currentLevel,
        referencePeriod: matrix!.referencePeriod,
      }),
    });
    await loadData();
  }

  async function handleDelete(itemId: string) {
    await fetch(`/api/skill-matrix/${matrix!.id}/items?itemId=${itemId}`, { method: 'DELETE' });
    await loadData();
  }

  function renderGap(item: MatrixItem) {
    if (item.evaluationState !== 'VALUTATO' || item.currentLevel === null) {
      return <span className="text-xs text-slate-400">Non valutato</span>;
    }
    const gap = item.requiredLevel - item.currentLevel;
    if (gap >= 2) {
      return <span className="text-xs font-semibold px-2 py-0.5 rounded bg-red-50 text-red-700">+{gap} (Priorità alta)</span>;
    }
    if (gap === 1) {
      return <span className="text-xs font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-700">+1 (Da consolidare)</span>;
    }
    if (gap === 0) {
      return <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">0 (In linea)</span>;
    }
    return <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700">{gap} (Superiore)</span>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Skill Matrix: {person ? `${person.firstName} ${person.lastName}` : 'Scheda'}
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Periodo: {matrix.referencePeriod} · Gap = Livello richiesto − Livello attuale (calcolato solo se valutato).
        </p>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200">
        <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
          <Plus className="w-4 h-4" /> Aggiungi competenza alla matrice
        </h2>
        <form onSubmit={handleAddCompetency} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            required
            value={selectedCompId}
            onChange={(e) => setSelectedCompId(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="">Seleziona competenza dalla libreria *</option>
            {library.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.category})
              </option>
            ))}
          </select>
          <select
            value={requiredLevel}
            onChange={(e) => setRequiredLevel(Number(e.target.value))}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            {[1, 2, 3, 4, 5].map((l) => (
              <option key={l} value={l}>
                Livello richiesto: {l}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800"
          >
            Aggiungi competenza
          </button>
        </form>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3 font-medium">Competenza</th>
                <th className="px-4 py-3 font-medium">Richiesto (1-5)</th>
                <th className="px-4 py-3 font-medium">Attuale (1-5)</th>
                <th className="px-4 py-3 font-medium">Gap</th>
                <th className="px-4 py-3 font-medium">Azioni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {matrix.items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    Matrice vuota. Seleziona singolarmente le competenze dal pannello sopra.
                  </td>
                </tr>
              ) : (
                matrix.items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{item.competency?.name || 'Competenza'}</p>
                      <p className="text-xs text-slate-500">{item.competency?.category}</p>
                    </td>
                    <td className="px-4 py-3 font-medium">{item.requiredLevel}</td>
                    <td className="px-4 py-3">
                      <select
                        value={item.currentLevel ?? ''}
                        onChange={(e) => handleUpdateLevel(item.id, e.target.value)}
                        className="px-2 py-1 border border-slate-300 rounded text-xs"
                      >
                        <option value="">Non valutato</option>
                        {[1, 2, 3, 4, 5].map((l) => (
                          <option key={l} value={l}>
                            {l}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">{renderGap(item)}</td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="p-1 text-slate-400 hover:text-red-600"
                        title="Rimuovi"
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
    </div>
  );
}
