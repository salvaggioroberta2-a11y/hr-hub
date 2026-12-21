import React from 'react';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function AnalyticsPage() {
  const [peopleCount, plansCount, matricesCount, surveysCount] = await Promise.all([
    prisma.person.count(),
    prisma.onboardingPlan.count(),
    prisma.skillMatrix.count(),
    prisma.survey.count(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Analytics e Report per la Dirigenza</h1>
        <p className="text-sm text-slate-500 mt-1">
          Dati aggregati e reportistica esportabile previa approvazione HR.
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <p className="text-xs text-slate-500 uppercase">Persone</p>
          <p className="text-2xl font-semibold mt-1">{peopleCount}</p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <p className="text-xs text-slate-500 uppercase">Onboarding</p>
          <p className="text-2xl font-semibold mt-1">{plansCount}</p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <p className="text-xs text-slate-500 uppercase">Skill Matrix</p>
          <p className="text-2xl font-semibold mt-1">{matricesCount}</p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <p className="text-xs text-slate-500 uppercase">Survey</p>
          <p className="text-2xl font-semibold mt-1">{surveysCount}</p>
        </div>
      </div>
    </div>
  );
}
