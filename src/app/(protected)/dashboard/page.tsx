import React from 'react';
import Link from 'next/link';
import { Building2, Users, UserPlus, Grid3X3, ArrowRight, CheckCircle2 } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { getAuthorizedCompanyIds, getSessionUser } from '@/lib/auth';

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const allowed = await getAuthorizedCompanyIds(user);
  const companyFilter = allowed === 'ALL' ? {} : { id: { in: allowed } };
  const personFilter = allowed === 'ALL' ? {} : { companyId: { in: allowed } };

  const [companiesCount, peopleCount, recentPeople] = await Promise.all([
    prisma.company.count({ where: companyFilter }),
    prisma.person.count({ where: personFilter }),
    prisma.person.findMany({
      where: personFilter,
      include: { company: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
  ]);

  const stats = [
    { label: 'Aziende gestite', value: companiesCount, icon: Building2, href: '/companies' },
    { label: 'Persone in anagrafica', value: peopleCount, icon: Users, href: '/people' },
    { label: 'Onboarding attivi', value: 0, icon: UserPlus, href: '/onboarding' },
    { label: 'Skill Matrix', value: 0, icon: Grid3X3, href: '/skill-matrix' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Dashboard Operativa HR</h1>
        <p className="text-sm text-slate-500 mt-1">
          Panoramica delle attività, anagrafiche e stato integrazioni.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Link
              key={s.label}
              href={s.href}
              className="bg-white p-5 rounded-xl border border-slate-200 hover:border-slate-300 transition-colors flex items-start justify-between"
            >
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                  {s.label}
                </p>
                <p className="text-2xl font-semibold text-slate-900 mt-2">{s.value}</p>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-100 text-slate-700">
                <Icon className="w-5 h-5" />
              </div>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Ultime persone inserite</h2>
            <Link
              href="/people"
              className="text-xs font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              Vedi tutte <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {recentPeople.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              Nessuna persona presente in anagrafica.{' '}
              <Link href="/people" className="text-blue-600 underline">
                Inserisci la prima persona
              </Link>
              .
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentPeople.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {p.firstName} {p.lastName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {p.roleTitle || 'Ruolo non specificato'} · {p.company.name}
                    </p>
                  </div>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    {p.seniority || 'N/D'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Stato Sistema & Factorial</h2>
          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-2 text-emerald-700">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Database persistente attivo</span>
            </div>
            <div className="flex items-center gap-2 text-emerald-700">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Separazione multiaziendale attiva</span>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600">
              <strong>Integrazione Factorial:</strong> da configurare in Fase 9 (Export &
              Integration Center).
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
