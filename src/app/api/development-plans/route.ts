import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthorizedCompanyIds, getSessionUser } from '@/lib/auth';

const createPlanSchema = z.object({
  companyId: z.string().min(1),
  personId: z.string().min(1),
  title: z.string().min(2),
  period: z.string().min(2),
  action: z
    .object({
      competencyName: z.string().min(2),
      developmentGoal: z.string().min(2),
      proposedAction: z.string().min(2),
      modality: z.string().min(2),
      kpi: z.string().optional(),
      owner: z.string().optional(),
      dueDate: z.string().optional(),
    })
    .optional(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const allowed = await getAuthorizedCompanyIds(user);
  const plans = await prisma.developmentPlan.findMany({
    where: allowed === 'ALL' ? undefined : { companyId: { in: allowed } },
    include: { actions: true },
    orderBy: { createdAt: 'desc' },
  });

  const personIds = [...new Set(plans.map((p) => p.personId))];
  const people = await prisma.person.findMany({
    where: { id: { in: personIds } },
    select: { id: true, firstName: true, lastName: true },
  });
  const personMap = new Map(people.map((p) => [p.id, p]));

  return NextResponse.json({
    plans: plans.map((p) => ({ ...p, person: personMap.get(p.personId) || null })),
  });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const body = await req.json();
  const parsed = createPlanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Dati non validi' }, { status: 400 });
  }

  const plan = await prisma.developmentPlan.create({
    data: {
      companyId: parsed.data.companyId,
      personId: parsed.data.personId,
      title: parsed.data.title.trim(),
      period: parsed.data.period.trim(),
      actions: parsed.data.action
        ? {
            create: {
              competencyName: parsed.data.action.competencyName.trim(),
              developmentGoal: parsed.data.action.developmentGoal.trim(),
              proposedAction: parsed.data.action.proposedAction.trim(),
              modality: parsed.data.action.modality,
              kpi: parsed.data.action.kpi?.trim() || null,
              owner: parsed.data.action.owner?.trim() || null,
              dueDate: parsed.data.action.dueDate?.trim() || null,
            },
          }
        : undefined,
    },
    include: { actions: true },
  });

  return NextResponse.json({ plan }, { status: 201 });
}
