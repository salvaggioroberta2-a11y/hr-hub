import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthorizedCompanyIds, getSessionUser } from '@/lib/auth';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const { id } = await context.params;
  const plan = await prisma.onboardingPlan.findUnique({
    where: { id },
    include: {
      phases: {
        include: { items: { orderBy: { createdAt: 'asc' } } },
        orderBy: { period: 'asc' },
      },
    },
  });

  if (!plan) return NextResponse.json({ error: 'Scheda non trovata' }, { status: 404 });

  const allowed = await getAuthorizedCompanyIds(user);
  if (allowed !== 'ALL' && !allowed.includes(plan.companyId)) {
    return NextResponse.json({ error: 'Accesso negato' }, { status: 403 });
  }

  const [person, company, role] = await Promise.all([
    prisma.person.findUnique({ where: { id: plan.personId } }),
    prisma.company.findUnique({ where: { id: plan.companyId } }),
    plan.roleId ? prisma.role.findUnique({ where: { id: plan.roleId } }) : null,
  ]);

  return NextResponse.json({ plan, person, company, role });
}
