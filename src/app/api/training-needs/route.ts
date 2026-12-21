import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthorizedCompanyIds, getSessionUser } from '@/lib/auth';

const createNeedSchema = z.object({
  companyId: z.string().min(1),
  trainingArea: z.string().min(2),
  competencyName: z.string().optional(),
  targetAudience: z.string().min(2),
  identifiedNeed: z.string().min(2),
  trainingObjective: z.string().optional(),
  modality: z.string().optional(),
  priority: z.enum(['ALTA', 'MEDIA', 'BASSA']).optional(),
  period: z.string().optional(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const allowed = await getAuthorizedCompanyIds(user);
  const needs = await prisma.trainingNeed.findMany({
    where: allowed === 'ALL' ? undefined : { companyId: { in: allowed } },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ needs });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const body = await req.json();
  const parsed = createNeedSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Dati non validi' }, { status: 400 });
  }

  const need = await prisma.trainingNeed.create({
    data: {
      companyId: parsed.data.companyId,
      trainingArea: parsed.data.trainingArea.trim(),
      competencyName: parsed.data.competencyName?.trim() || null,
      targetAudience: parsed.data.targetAudience.trim(),
      identifiedNeed: parsed.data.identifiedNeed.trim(),
      trainingObjective: parsed.data.trainingObjective?.trim() || null,
      modality: parsed.data.modality?.trim() || null,
      priority: parsed.data.priority || 'MEDIA',
      period: parsed.data.period?.trim() || null,
    },
  });

  return NextResponse.json({ need }, { status: 201 });
}
