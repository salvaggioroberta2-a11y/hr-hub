import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthorizedCompanyIds, getSessionUser } from '@/lib/auth';

const createPersonSchema = z.object({
  companyId: z.string().min(1, 'Azienda richiesta'),
  firstName: z.string().min(1, 'Nome richiesto'),
  lastName: z.string().min(1, 'Cognome richiesto'),
  email: z.string().email('Email aziendale non valida'),
  roleTitle: z.string().optional(),
  seniority: z.enum(['JUNIOR', 'MIDDLE', 'SENIOR']).optional(),
  managerName: z.string().optional(),
  buddyName: z.string().optional(),
  hireDate: z.string().optional(),
  priorExperience: z.string().optional(),
  documentedSkills: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const allowed = await getAuthorizedCompanyIds(user);
  const companyIdParam = req.nextUrl.searchParams.get('companyId');

  const where: Record<string, unknown> = {};
  if (allowed !== 'ALL') {
    where.companyId = { in: allowed };
  }
  if (companyIdParam) {
    if (allowed !== 'ALL' && !allowed.includes(companyIdParam)) {
      return NextResponse.json({ error: 'Accesso negato a questa azienda' }, { status: 403 });
    }
    where.companyId = companyIdParam;
  }

  const people = await prisma.person.findMany({
    where,
    include: {
      company: { select: { id: true, name: true } },
      department: { select: { id: true, name: true } },
      location: { select: { id: true, name: true } },
    },
    orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
  });

  return NextResponse.json({ people });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const body = await req.json();
  const parsed = createPersonSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Dati non validi' },
      { status: 400 }
    );
  }

  const allowed = await getAuthorizedCompanyIds(user);
  if (allowed !== 'ALL' && !allowed.includes(parsed.data.companyId)) {
    return NextResponse.json({ error: 'Accesso negato a questa azienda' }, { status: 403 });
  }

  const person = await prisma.person.create({
    data: {
      companyId: parsed.data.companyId,
      firstName: parsed.data.firstName.trim(),
      lastName: parsed.data.lastName.trim(),
      email: parsed.data.email.toLowerCase().trim(),
      roleTitle: parsed.data.roleTitle?.trim() || null,
      seniority: parsed.data.seniority || null,
      managerName: parsed.data.managerName?.trim() || null,
      buddyName: parsed.data.buddyName?.trim() || null,
      hireDate: parsed.data.hireDate ? new Date(parsed.data.hireDate) : null,
      priorExperience: parsed.data.priorExperience?.trim() || null,
      documentedSkills: parsed.data.documentedSkills?.trim() || null,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: user.userId,
      companyId: person.companyId,
      action: 'CREATE',
      entity: 'Person',
      entityId: person.id,
      details: `Inserita persona ${person.firstName} ${person.lastName}`,
    },
  });

  return NextResponse.json({ person }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'ID persona richiesto' }, { status: 400 });

  const person = await prisma.person.findUnique({ where: { id } });
  if (!person) return NextResponse.json({ error: 'Persona non trovata' }, { status: 404 });

  const allowed = await getAuthorizedCompanyIds(user);
  if (allowed !== 'ALL' && !allowed.includes(person.companyId)) {
    return NextResponse.json({ error: 'Accesso negato' }, { status: 403 });
  }

  await prisma.person.delete({ where: { id } });

  await prisma.auditLog.create({
    data: {
      userId: user.userId,
      companyId: person.companyId,
      action: 'DELETE',
      entity: 'Person',
      entityId: id,
      details: `Eliminata persona ${person.firstName} ${person.lastName}`,
    },
  });

  return NextResponse.json({ ok: true });
}

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const body = await req.json();
  const { id, companyId, firstName, lastName, email, roleTitle, seniority, managerName, buddyName } = body;
  if (!id) return NextResponse.json({ error: 'ID persona richiesto' }, { status: 400 });

  const existing = await prisma.person.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: 'Persona non trovata' }, { status: 404 });

  const allowed = await getAuthorizedCompanyIds(user);
  if (allowed !== 'ALL' && !allowed.includes(existing.companyId)) {
    return NextResponse.json({ error: 'Accesso negato' }, { status: 403 });
  }
  if (companyId && allowed !== 'ALL' && !allowed.includes(companyId)) {
    return NextResponse.json({ error: 'Accesso negato alla nuova azienda' }, { status: 403 });
  }

  const updated = await prisma.person.update({
    where: { id },
    data: {
      companyId: companyId || existing.companyId,
      firstName: firstName?.trim() || existing.firstName,
      lastName: lastName?.trim() || existing.lastName,
      email: email?.toLowerCase().trim() || existing.email,
      roleTitle: roleTitle !== undefined ? (roleTitle?.trim() || null) : existing.roleTitle,
      seniority: seniority !== undefined ? (seniority || null) : existing.seniority,
      managerName: managerName !== undefined ? (managerName?.trim() || null) : existing.managerName,
      buddyName: buddyName !== undefined ? (buddyName?.trim() || null) : existing.buddyName,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: user.userId,
      companyId: updated.companyId,
      action: 'UPDATE',
      entity: 'Person',
      entityId: updated.id,
      details: `Aggiornato profilo di ${updated.firstName} ${updated.lastName}`,
    },
  });

  return NextResponse.json({ person: updated });
}
