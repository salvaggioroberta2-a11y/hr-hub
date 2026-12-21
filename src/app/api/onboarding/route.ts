import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthorizedCompanyIds, getSessionUser } from '@/lib/auth';

const createPlanSchema = z.object({
  companyId: z.string().min(1),
  personId: z.string().min(1),
  roleId: z.string().optional(),
  seniority: z.enum(['JUNIOR', 'MIDDLE', 'SENIOR']).optional(),
  managerName: z.string().optional(),
  buddyName: z.string().optional(),
  hireDate: z.string().optional(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const allowed = await getAuthorizedCompanyIds(user);
  const plans = await prisma.onboardingPlan.findMany({
    where: allowed === 'ALL' ? undefined : { companyId: { in: allowed } },
    include: {
      phases: {
        include: { _count: { select: { items: true } } },
        orderBy: { period: 'asc' },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  // Enrich with person & company names
  const personIds = [...new Set(plans.map((p) => p.personId))];
  const companyIds = [...new Set(plans.map((p) => p.companyId))];
  const [people, companies] = await Promise.all([
    prisma.person.findMany({ where: { id: { in: personIds } }, select: { id: true, firstName: true, lastName: true, roleTitle: true } }),
    prisma.company.findMany({ where: { id: { in: companyIds } }, select: { id: true, name: true } }),
  ]);

  const personMap = new Map(people.map((p) => [p.id, p]));
  const companyMap = new Map(companies.map((c) => [c.id, c]));

  const enriched = plans.map((plan) => ({
    ...plan,
    person: personMap.get(plan.personId) || null,
    company: companyMap.get(plan.companyId) || null,
  }));

  return NextResponse.json({ plans: enriched });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const body = await req.json();
  const parsed = createPlanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Dati non validi' }, { status: 400 });
  }

  const allowed = await getAuthorizedCompanyIds(user);
  if (allowed !== 'ALL' && !allowed.includes(parsed.data.companyId)) {
    return NextResponse.json({ error: 'Accesso negato' }, { status: 403 });
  }

  // Crea la scheda completamente VUOTA con le 3 fasi 30/60/90
  const plan = await prisma.onboardingPlan.create({
    data: {
      companyId: parsed.data.companyId,
      personId: parsed.data.personId,
      roleId: parsed.data.roleId || null,
      seniority: parsed.data.seniority || null,
      managerName: parsed.data.managerName?.trim() || null,
      buddyName: parsed.data.buddyName?.trim() || null,
      hireDate: parsed.data.hireDate ? new Date(parsed.data.hireDate) : null,
      phases: {
        create: [
          { period: 'DAYS_30', status: 'DA_PROGETTARE' },
          { period: 'DAYS_60', status: 'DA_PROGETTARE' },
          { period: 'DAYS_90', status: 'DA_PROGETTARE' },
        ],
      },
    },
    include: { phases: true },
  });

  await prisma.auditLog.create({
    data: {
      userId: user.userId,
      companyId: plan.companyId,
      action: 'CREATE',
      entity: 'OnboardingPlan',
      entityId: plan.id,
      details: 'Creata nuova scheda onboarding vuota (30/60/90)',
    },
  });

  return NextResponse.json({ plan }, { status: 201 });
}
