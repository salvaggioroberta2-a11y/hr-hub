'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Grid3X3, ArrowRight } from 'lucide-react';

interface MatrixSummary {
  id: string;
  referencePeriod: string;
  person: { firstName: string; lastName: string } | null;
  company: { name: string } | null;
  items: { requiredLevel: number; currentLevel: number | null; evaluationState: string }[];
}

export default function SkillMatrixListPage() {
  const router = useRouter();
  const [matrices, setMatrices] = useState<MatrixSummary[]>([]);
  const [companies, setCompanies] = useState<{ id: string; name: string }[]>([]);
  const [people, setPeople] = useState<{ id: string; companyId: string; firstName: string; lastName: string }[]>([]);

  const [companyId, setCompanyId] = useState('');
  const [personId, setPersonId] = useState('');
  const [referencePeriod, setReferencePeriod] = useState('2026-H1');
  const [creating, setCreating] = useState(false);

  async function loadAll() {
    const [mRes, cRes, pRes] = await Promise.all([
      fetch('/api/skill-matrix'),
      fetch('/api/companies'),
      fetch('/api/people'),
    ]);
    if (mRes.ok) setMatrices((await mRes.json()).matrices || []);
    if (cRes.ok) {
      const c = (await cRes.json()).companies || [];
      setCompanies(c);
      if (c.length > 0 && !companyId) setCompanyId(c[0].id);
    }
    if (pRes.ok) setPeople((await pRes.json()).people || []);
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredPeople = people.filter((p) => !companyId || p.companyId === companyId);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!companyId || !personId) return;
    setCreating(true);
    try {
      const res = await fetch('/api/skill-matrix', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyId, personId, referencePeriod }),
      });
      if (res.ok) {
        const data = await res.json();
        router.push(`/skill-matrix/${data.matrix.id}`);
      }
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Skill Matrix & Gap Analysis</h1>
        <p className="text-sm text-slate-500 mt-1">
          Ogni nuova matrice è inizialmente vuota. Le competenze non valutate restano prive di valore numerico.
        </p>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200">
        <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
          <Grid3X3 className="w-4 h-4" /> Nuova Skill Matrix Individuale (Vuota)
        </h2>
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <select
            required
            value={companyId}
            onChange={(e) => {
              setCompanyId(e.target.value);
              setPersonId('');
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="">Azienda *</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            required
            value={personId}
            onChange={(e) => setPersonId(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="">Dipendente *</option>
            {filteredPeople.map((p) => (
              <option key={p.id} value={p.id}>
                {p.firstName} {p.lastName}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            placeholder="Periodo (es. 2026-H1)"
            value={referencePeriod}
            onChange={(e) => setReferencePeriod(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <button
            type="submit"
            disabled={creating}
            className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 disabled:opacity-50"
          >
            {creating ? 'Creazione...' : 'Crea matrice vuota'}
          </button>
        </form>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
        {matrices.length === 0 ? (
          <p className="p-6 text-sm text-slate-500 text-center">Nessuna Skill Matrix creata.</p>
        ) : (
          matrices.map((m) => {
            const evaluated = m.items.filter((i) => i.evaluationState === 'VALUTATO').length;
            return (
              <Link
                key={m.id}
                href={`/skill-matrix/${m.id}`}
                className="p-4 flex items-center justify-between hover:bg-slate-50/70"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {m.person ? `${m.person.firstName} ${m.person.lastName}` : 'Dipendente'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {m.company?.name} · Periodo: {m.referencePeriod} · Competenze: {m.items.length} (Valutate: {evaluated})
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
}
