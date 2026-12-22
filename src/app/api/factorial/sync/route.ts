import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const { companyId, apiKey, action = 'test' } = await req.json();
  if (!companyId) return NextResponse.json({ error: 'companyId richiesto' }, { status: 400 });

  let company = await prisma.company.findUnique({ where: { id: companyId } });
  if (!company) return NextResponse.json({ error: 'Azienda non trovata' }, { status: 404 });

  if (apiKey && typeof apiKey === 'string' && apiKey.trim()) {
    company = await prisma.company.update({
      where: { id: companyId },
      data: { factorialApiKey: apiKey.trim() },
    });
  }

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
      { error: 'API Key Factorial non configurata. Incollala nel campo sopra.' },
      { status: 400 }
    );
  }

  try {
    const res = await fetch('https://api.factorialhr.com/api/2026-10-01/resources/employees/employees', {
      headers: {
        'x-api-key': company.factorialApiKey,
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

    const payload = await res.json();
    const list = Array.isArray(payload) ? payload : Array.isArray(payload?.data) ? payload.data : [];
    let importedCount = 0;

    if (action === 'import') {
      for (const emp of list) {
        const email = (emp.email || emp.login_email || '').toLowerCase().trim();
        if (!email) continue;
        const roleTitle = (emp.role || emp.job_title || emp.position || '').trim() || null;

        await prisma.person.upsert({
          where: { companyId_email: { companyId: company.id, email } },
          update: {
            factorialId: String(emp.id),
            firstName: emp.first_name || 'Nome',
            lastName: emp.last_name || 'Cognome',
            roleTitle: roleTitle || undefined,
          },
          create: {
            companyId: company.id,
            factorialId: String(emp.id),
            firstName: emp.first_name || 'Nome',
            lastName: emp.last_name || 'Cognome',
            email,
            roleTitle,
          },
        });

        if (roleTitle) {
          const existingRole = await prisma.role.findFirst({
            where: { companyId: company.id, name: roleTitle },
          });
          if (!existingRole) {
            await prisma.role.create({
              data: { companyId: company.id, name: roleTitle },
            });
          }
        }
        importedCount++;
      }
    }

    await prisma.factorialSyncLog.create({
      data: {
        companyId: company.id,
        direction: 'INBOUND',
        entity: 'EMPLOYEES',
        status: 'SUCCESS',
        message:
          action === 'import'
            ? `Importati/aggiornati ${importedCount} dipendenti da Factorial.`
            : `Connessione verificata. Dipendenti letti da Factorial: ${list.length}`,
      },
    });

    return NextResponse.json({ ok: true, employeesCount: list.length, importedCount });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Errore di rete verso Factorial';
    await prisma.factorialSyncLog.create({
      data: { companyId: company.id, direction: 'INBOUND', entity: 'EMPLOYEES', status: 'ERROR', message: msg },
    });
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
