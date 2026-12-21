import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthorizedCompanyIds, getSessionUser } from '@/lib/auth';

const createCompanySchema = z.object({
  name: z.string().min(2, 'Nome azienda richiesto'),
  legalName: z.string().optional(),
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  secondaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  aiEnabled: z.boolean().optional(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const allowed = await getAuthorizedCompanyIds(user);
  const companies = await prisma.company.findMany({
    where: allowed === 'ALL' ? undefined : { id: { in: allowed } },
    include: {
      _count: { select: { people: true, departments: true, locations: true } },
    },
    orderBy: { name: 'asc' },
  });

  return NextResponse.json({ companies });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
  if (user.role !== 'SUPER_ADMIN_HR') {
    return NextResponse.json(
      { error: 'Solo il Super Admin HR può creare nuove aziende' },
      { status: 403 }
    );
  }

  const body = await req.json();
  const parsed = createCompanySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Dati non validi' },
      { status: 400 }
    );
  }

  const company = await prisma.company.create({
    data: {
      name: parsed.data.name.trim(),
      legalName: parsed.data.legalName?.trim() || parsed.data.name.trim(),
      primaryColor: parsed.data.primaryColor || '#0f172a',
      secondaryColor: parsed.data.secondaryColor || '#2563eb',
      aiEnabled: parsed.data.aiEnabled ?? true,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: user.userId,
      companyId: company.id,
      action: 'CREATE',
      entity: 'Company',
      entityId: company.id,
      details: `Creata azienda ${company.name}`,
    },
  });

  return NextResponse.json({ company }, { status: 201 });
}
