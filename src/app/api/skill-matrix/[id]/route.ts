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
  const matrix = await prisma.skillMatrix.findUnique({
    where: { id },
    include: {
      items: {
        include: { history: { orderBy: { recordedAt: 'desc' } } },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      },
    },
  });

  if (!matrix) return NextResponse.json({ error: 'Skill Matrix non trovata' }, { status: 404 });

  const allowed = await getAuthorizedCompanyIds(user);
  if (allowed !== 'ALL' && !allowed.includes(matrix.companyId)) {
    return NextResponse.json({ error: 'Accesso negato' }, { status: 403 });
  }

  const compIds = matrix.items.map((i) => i.competencyId);
  const [person, company, competencies] = await Promise.all([
    prisma.person.findUnique({ where: { id: matrix.personId } }),
    prisma.company.findUnique({ where: { id: matrix.companyId } }),
    prisma.competency.findMany({
      where: { id: { in: compIds } },
      include: { levels: { orderBy: { level: 'asc' } } },
    }),
  ]);

  const compMap = new Map(competencies.map((c) => [c.id, c]));
  const items = matrix.items.map((item) => ({
    ...item,
    competency: compMap.get(item.competencyId) || null,
  }));

  return NextResponse.json({ matrix: { ...matrix, items }, person, company });
}
