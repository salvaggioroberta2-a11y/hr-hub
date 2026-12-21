import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthorizedCompanyIds, getSessionUser } from '@/lib/auth';

const createRoleSchema = z.object({
  companyId: z.string().nullable().optional(),
  name: z.string().min(2, 'Denominazione ruolo richiesta'),
  department: z.string().optional(),
  description: z.string().optional(),
  purpose: z.string().optional(),
  responsibilities: z.string().optional(),
  operationalActivities: z.string().optional(),
  tools: z.string().optional(),
  referenceProcedures: z.string().optional(),
  suggestedKpis: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const allowed = await getAuthorizedCompanyIds(user);
  const companyId = req.nextUrl.searchParams.get('companyId');

  const where: Record<string, unknown> = {};
  if (companyId) {
    where.OR = [{ companyId }, { companyId: null }];
  } else if (allowed !== 'ALL') {
    where.OR = [{ companyId: { in: allowed } }, { companyId: null }];
  }

  const roles = await prisma.role.findMany({
    where,
    include: {
      _count: { select: { competencySuggestions: true, activities: true } },
    },
    orderBy: { name: 'asc' },
  });

  return NextResponse.json({ roles });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const body = await req.json();
  const parsed = createRoleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Dati non validi' },
      { status: 400 }
    );
  }

  const role = await prisma.role.create({
    data: {
      companyId: parsed.data.companyId || null,
      name: parsed.data.name.trim(),
      department: parsed.data.department?.trim() || null,
      description: parsed.data.description?.trim() || null,
      purpose: parsed.data.purpose?.trim() || null,
      responsibilities: parsed.data.responsibilities?.trim() || null,
      operationalActivities: parsed.data.operationalActivities?.trim() || null,
      tools: parsed.data.tools?.trim() || null,
      referenceProcedures: parsed.data.referenceProcedures?.trim() || null,
      suggestedKpis: parsed.data.suggestedKpis?.trim() || null,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: user.userId,
      companyId: role.companyId,
      action: 'CREATE',
      entity: 'Role',
      entityId: role.id,
      details: `Creato ruolo ${role.name}`,
    },
  });

  return NextResponse.json({ role }, { status: 201 });
}
