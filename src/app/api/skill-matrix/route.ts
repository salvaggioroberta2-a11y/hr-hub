import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthorizedCompanyIds, getSessionUser } from '@/lib/auth';

const createMatrixSchema = z.object({
  companyId: z.string().min(1),
  personId: z.string().min(1),
  roleId: z.string().optional(),
  seniority: z.enum(['JUNIOR', 'MIDDLE', 'SENIOR']).optional(),
  referencePeriod: z.string().min(2, 'Periodo di riferimento richiesto'),
  managerName: z.string().optional(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const allowed = await getAuthorizedCompanyIds(user);
  const matrices = await prisma.skillMatrix.findMany({
    where: allowed === 'ALL' ? undefined : { companyId: { in: allowed } },
    include: {
      items: { select: { requiredLevel: true, currentLevel: true, evaluationState: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  const personIds = [...new Set(matrices.map((m) => m.personId))];
  const companyIds = [...new Set(matrices.map((m) => m.companyId))];
  const [people, companies] = await Promise.all([
    prisma.person.findMany({
      where: { id: { in: personIds } },
      select: { id: true, firstName: true, lastName: true, roleTitle: true },
    }),
    prisma.company.findMany({
      where: { id: { in: companyIds } },
      select: { id: true, name: true },
    }),
  ]);

  const personMap = new Map(people.map((p) => [p.id, p]));
  const companyMap = new Map(companies.map((c) => [c.id, c]));

  const enriched = matrices.map((m) => ({
    ...m,
    person: personMap.get(m.personId) || null,
    company: companyMap.get(m.companyId) || null,
  }));

  return NextResponse.json({ matrices: enriched });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const body = await req.json();
  const parsed = createMatrixSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Dati non validi' },
      { status: 400 }
    );
  }

  const allowed = await getAuthorizedCompanyIds(user);
  if (allowed !== 'ALL' && !allowed.includes(parsed.data.companyId)) {
    return NextResponse.json({ error: 'Accesso negato' }, { status: 403 });
  }

  // Crea la Skill Matrix completamente VUOTA
  const matrix = await prisma.skillMatrix.create({
    data: {
      companyId: parsed.data.companyId,
      personId: parsed.data.personId,
      roleId: parsed.data.roleId || null,
      seniority: parsed.data.seniority || null,
      referencePeriod: parsed.data.referencePeriod.trim(),
      managerName: parsed.data.managerName?.trim() || null,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: user.userId,
      companyId: matrix.companyId,
      action: 'CREATE',
      entity: 'SkillMatrix',
      entityId: matrix.id,
      details: `Creata Skill Matrix vuota (${matrix.referencePeriod})`,
    },
  });

  return NextResponse.json({ matrix }, { status: 201 });
}
