import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const { companyId } = await req.json();
  if (!companyId) return NextResponse.json({ error: 'companyId richiesto' }, { status: 400 });

  const company = await prisma.company.findUnique({ where: { id: companyId } });
  if (!company) return NextResponse.json({ error: 'Azienda non trovata' }, { status: 404 });

  if (!company.factorialApiKey) {
    await prisma.factorialSyncLog.create({
      data: {
        companyId: company.id,
        direction: 'INBOUND',
        entity: 'EMPLOYEES',
        status: 'ERROR',
        message: 'API Key Factorial non configurata per questa azienda.',
      },
    });
    return NextResponse.json(
      { error: 'API Key Factorial non configurata. Inseriscila nelle impostazioni aziendali.' },
      { status: 400 }
    );
  }

  try {
    const res = await fetch('https://api.factorialhr.com/api/v1/employees', {
      headers: {
        Authorization: `Bearer ${company.factorialApiKey}`,
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      const msg = `Errore API Factorial: HTTP ${res.status}`;
      await prisma.factorialSyncLog.create({
        data: { companyId: company.id, direction: 'INBOUND', entity: 'EMPLOYEES', status: 'ERROR', message: msg },
      });
      return NextResponse.json({ error: msg }, { status: 502 });
    }

    const employees = await res.json();
    const count = Array.isArray(employees) ? employees.length : 0;

    await prisma.factorialSyncLog.create({
      data: {
        companyId: company.id,
        direction: 'INBOUND',
        entity: 'EMPLOYEES',
        status: 'SUCCESS',
        message: `Connessione verificata. Dipendenti letti da Factorial: ${count}`,
      },
    });

    return NextResponse.json({ ok: true, employeesCount: count });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Errore di rete verso Factorial';
    await prisma.factorialSyncLog.create({
      data: { companyId: company.id, direction: 'INBOUND', entity: 'EMPLOYEES', status: 'ERROR', message: msg },
    });
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
