'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { UserPlus, ArrowRight } from 'lucide-react';

interface Plan {
  id: string;
  status: string;
  seniority: string | null;
  person: { firstName: string; lastName: string; roleTitle: string | null } | null;
  company: { name: string } | null;
  phases: { period: string; _count: { items: number } }[];
}

export default function OnboardingListPage() {
  const router = useRouter();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [companies, setCompanies] = useState<{ id: string; name: string }[]>([]);
  const [people, setPeople] = useState<{ id: string; companyId: string; firstName: string; lastName: string }[]>([]);
  const [roles, setRoles] = useState<{ id: string; name: string }[]>([]);

  const [companyId, setCompanyId] = useState('');
  const [personId, setPersonId] = useState('');
  const [roleId, setRoleId] = useState('');
  const [seniority, setSeniority] = useState('');
  const [managerName, setManagerName] = useState('');
  const [creating, setCreating] = useState(false);

  async function loadAll() {
    const [pRes, cRes, pplRes, rRes] = await Promise.all([
      fetch('/api/onboarding'),
      fetch('/api/companies'),
      fetch('/api/people'),
      fetch('/api/roles'),
    ]);
    if (pRes.ok) setPlans((await pRes.json()).plans || []);
    if (cRes.ok) {
      const c = (await cRes.json()).companies || [];
      setCompanies(c);
      if (c.length > 0 && !companyId) setCompanyId(c[0].id);
    }
    if (pplRes.ok) setPeople((await pplRes.json()).people || []);
    if (rRes.ok) setRoles((await rRes.json()).roles || []);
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
      const res = await fetch('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyId,
          personId,
          roleId: roleId || undefined,
          seniority: seniority || undefined,
          managerName: managerName || undefined,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        router.push(`/onboarding/${data.plan.id}`);
      }
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Onboarding Builder (30 / 60 / 90 giorni)</h1>
        <p className="text-sm text-slate-500 mt-1">
          Ogni nuova scheda si apre completamente vuota. Il ruolo funge da filtro intelligente, senza inserimenti automatici.
        </p>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200">
        <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
          <UserPlus className="w-4 h-4" /> Nuova Scheda Onboarding (Vuota)
        </h2>
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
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

          <select
            value={roleId}
            onChange={(e) => setRoleId(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="">Ruolo (filtro libreria)</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>

          <select
            value={seniority}
            onChange={(e) => setSeniority(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="">Seniority</option>
            <option value="JUNIOR">Junior</option>
            <option value="MIDDLE">Middle</option>
            <option value="SENIOR">Senior</option>
          </select>

          <input
            type="text"
            placeholder="Responsabile"
            value={managerName}
            onChange={(e) => setManagerName(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />

          <button
            type="submit"
            disabled={creating}
            className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 disabled:opacity-50"
          >
            {creating ? 'Creazione...' : 'Crea scheda vuota'}
          </button>
        </form>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
        {plans.length === 0 ? (
          <p className="p-6 text-sm text-slate-500 text-center">
            Nessuna scheda onboarding creata.
          </p>
        ) : (
          plans.map((plan) => {
            const totalItems = plan.phases.reduce((acc, ph) => acc + ph._count.items, 0);
            return (
              <Link
                key={plan.id}
                href={`/onboarding/${plan.id}`}
                className="p-4 flex items-center justify-between hover:bg-slate-50/70 transition-colors"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {plan.person ? `${plan.person.firstName} ${plan.person.lastName}` : 'Dipendente'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {plan.company?.name} · Attività totali: {totalItems}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                    {plan.status}
                  </span>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                </div>
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
}
