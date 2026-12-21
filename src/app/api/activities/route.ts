import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthorizedCompanyIds, getSessionUser } from '@/lib/auth';

const createActivitySchema = z.object({
  companyId: z.string().nullable().optional(),
  title: z.string().min(2, 'Titolo attività richiesto'),
  description: z.string().optional(),
  expectedResult: z.string().optional(),
  kpi: z.string().optional(),
  targetValue: z.string().optional(),
  unitOfMeasure: z.string().optional(),
  verificationMethod: z.string().optional(),
  requiredEvidences: z.string().optional(),
  suggestedPeriod: z.enum(['DAYS_30', 'DAYS_60', 'DAYS_90']).nullable().optional(),
  suggestedAutonomy: z.number().int().min(1).max(5).nullable().optional(),
  roleId: z.string().nullable().optional(),
  competencyId: z.string().nullable().optional(),
});

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const allowed = await getAuthorizedCompanyIds(user);
  const roleId = req.nextUrl.searchParams.get('roleId');
  const period = req.nextUrl.searchParams.get('period');

  const where: Record<string, unknown> = {};
  if (allowed !== 'ALL') {
    where.OR = [{ companyId: { in: allowed } }, { companyId: null }];
  }
  if (roleId) where.roleId = roleId;
  if (period) where.suggestedPeriod = period;

  const activities = await prisma.activityObjective.findMany({
    where,
    include: {
      role: { select: { id: true, name: true } },
      competency: { select: { id: true, name: true } },
    },
    orderBy: { title: 'asc' },
  });

  return NextResponse.json({ activities });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const body = await req.json();
  const parsed = createActivitySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Dati non validi' },
      { status: 400 }
    );
  }

  const activity = await prisma.activityObjective.create({
    data: {
      companyId: parsed.data.companyId || null,
      title: parsed.data.title.trim(),
      description: parsed.data.description?.trim() || null,
      expectedResult: parsed.data.expectedResult?.trim() || null,
      kpi: parsed.data.kpi?.trim() || null,
      targetValue: parsed.data.targetValue?.trim() || null,
      unitOfMeasure: parsed.data.unitOfMeasure?.trim() || null,
      verificationMethod: parsed.data.verificationMethod?.trim() || null,
      requiredEvidences: parsed.data.requiredEvidences?.trim() || null,
      suggestedPeriod: parsed.data.suggestedPeriod || null,
      suggestedAutonomy: parsed.data.suggestedAutonomy || null,
      roleId: parsed.data.roleId || null,
      competencyId: parsed.data.competencyId || null,
    },
  });

  return NextResponse.json({ activity }, { status: 201 });
}
