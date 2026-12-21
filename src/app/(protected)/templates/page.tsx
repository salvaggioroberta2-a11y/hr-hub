import React from 'react';

export default function TemplatesPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold text-slate-900">Template e Versionamento</h1>
      <p className="text-sm text-slate-500">
        Archivio modelli di supporto per Onboarding, Skill Matrix, PDI, Survey e Prompt Factorial One.
        I template non vengono mai applicati automaticamente alle schede individuali.
      </p>
      <div className="bg-white p-6 rounded-xl border border-slate-200 text-sm text-slate-600">
        Nessun template salvato al momento. Puoi salvare modelli riutilizzabili dalle rispettive sezioni.
      </div>
    </div>
  );
}
