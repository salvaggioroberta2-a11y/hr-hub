import React from 'react';
import { getSessionUser } from '@/lib/auth';

export default async function SettingsPage() {
  const user = await getSessionUser();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Impostazioni & Sicurezza</h1>
        <p className="text-sm text-slate-500 mt-1">
          Configurazione utenti HR, permessi multiaziendali, sicurezza GDPR e integrazioni.
        </p>
      </div>
      <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-2 text-sm">
        <p>
          <strong>Utente corrente:</strong> {user?.name} ({user?.email})
        </p>
        <p>
          <strong>Profilo:</strong> {user?.role}
        </p>
        <p className="text-xs text-slate-500 pt-2">
          Nota: Nessun dato personale viene inviato automaticamente a provider AI esterni senza configurazione esplicita.
        </p>
      </div>
    </div>
  );
}
