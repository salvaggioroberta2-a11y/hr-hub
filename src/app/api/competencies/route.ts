import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthorizedCompanyIds, getSessionUser } from '@/lib/auth';

const DEFAULT_LEVEL_LABELS: Record<number, { label: string; fallback: string }> = {
  1: { label: 'Base', fallback: 'Esegue attività semplici attraverso istruzioni, guida e supervisione.' },
  2: { label: 'Operativo', fallback: 'Esegue attività definite con supervisione periodica e supporto nelle situazioni non standard.' },
  3: { label: 'Autonomo', fallback: 'Gestisce autonomamente attività complete e situazioni professionali ordinarie.' },
  4: { label: 'Avanzato', fallback: 'Gestisce situazioni complesse, ottimizza i processi e supporta professionalmente i colleghi.' },
  5: { label: 'Esperto/Leader', fallback: 'Rappresenta un riferimento professionale, definisce standard, trasferisce competenze e contribuisce all’innovazione.' },
};

const createCompetencySchema = z.object({
  companyId: z.string().nullable().optional(),
  code: z.string().optional(),
  name: z.string().min(2, 'Nome competenza richiesto'),
  category: z.enum(['HARD', 'SOFT', 'ORGANIZZATIVA', 'DIGITALE', 'MANAGERIALE', 'TRASVERSALE']),
  area: z.string().optional(),
  definition: z.string().optional(),
  description: z.string().optional(),
  observableIndicators: z.string().optional(),
  requiredEvidences: z.string().optional(),
  professionalStandards: z.string().optional(),
  normativeReferences: z.string().optional(),
  levels: z
    .array(
      z.object({
        level: z.number().int().min(1).max(5),
        behavioralExpectation: z.string().min(1),
      })
    )
    .optional(),
});

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const allowed = await getAuthorizedCompanyIds(user);
  const category = req.nextUrl.searchParams.get('category');

  const where: Record<string, unknown> = {};
  if (allowed !== 'ALL') {
    where.OR = [{ companyId: { in: allowed } }, { companyId: null }];
  }
  if (category) {
    where.category = category;
  }

  const competencies = await prisma.competency.findMany({
    where,
    include: {
      levels: { orderBy: { level: 'asc' } },
    },
    orderBy: [{ area: 'asc' }, { name: 'asc' }],
  });

  return NextResponse.json({ competencies });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const body = await req.json();
  const parsed = createCompetencySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Dati non validi' },
      { status: 400 }
    );
  }

  const customLevels = new Map(
    (parsed.data.levels || []).map((l) => [l.level, l.behavioralExpectation])
  );

  const competency = await prisma.competency.create({
    data: {
      companyId: parsed.data.companyId || null,
      code: parsed.data.code?.trim() || null,
      name: parsed.data.name.trim(),
      category: parsed.data.category,
      area: parsed.data.area?.trim() || null,
      definition: parsed.data.definition?.trim() || null,
      description: parsed.data.description?.trim() || null,
      observableIndicators: parsed.data.observableIndicators?.trim() || null,
      requiredEvidences: parsed.data.requiredEvidences?.trim() || null,
      professionalStandards: parsed.data.professionalStandards?.trim() || null,
      normativeReferences: parsed.data.normativeReferences?.trim() || null,
      levels: {
        create: [1, 2, 3, 4, 5].map((lvl) => ({
          level: lvl,
          label: DEFAULT_LEVEL_LABELS[lvl].label,
          behavioralExpectation:
            customLevels.get(lvl)?.trim() || DEFAULT_LEVEL_LABELS[lvl].fallback,
        })),
      },
    },
    include: { levels: { orderBy: { level: 'asc' } } },
  });

  await prisma.auditLog.create({
    data: {
      userId: user.userId,
      companyId: competency.companyId,
      action: 'CREATE',
      entity: 'Competency',
      entityId: competency.id,
      details: `Creata competenza ${competency.name}`,
    },
  });

  return NextResponse.json({ competency }, { status: 201 });
}
