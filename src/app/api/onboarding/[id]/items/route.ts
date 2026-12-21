import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

const addItemSchema = z.object({
  phaseId: z.string().min(1),
  sourceActivityId: z.string().optional(),
  title: z.string().min(2),
  expectedResult: z.string().optional(),
  kpi: z.string().optional(),
  targetValue: z.string().optional(),
  dueDate: z.string().optional(),
  verificationMethod: z.string().optional(),
  evidences: z.string().optional(),
  documentResources: z.string().optional(),
  notes: z.string().optional(),
  expectedAutonomy: z.number().int().min(1).max(5).optional(),
  priority: z.enum(['ALTA', 'MEDIA', 'BASSA']).optional(),
  saveToLibrary: z.boolean().optional(),
  companyId: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const body = await req.json();
  const parsed = addItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Dati non validi' }, { status: 400 });
  }

  let sourceActivityId = parsed.data.sourceActivityId || null;

  if (parsed.data.saveToLibrary && !sourceActivityId) {
    const createdAct = await prisma.activityObjective.create({
      data: {
        companyId: parsed.data.companyId || null,
        title: parsed.data.title.trim(),
        expectedResult: parsed.data.expectedResult?.trim() || null,
        kpi: parsed.data.kpi?.trim() || null,
        targetValue: parsed.data.targetValue?.trim() || null,
        verificationMethod: parsed.data.verificationMethod?.trim() || null,
        requiredEvidences: parsed.data.evidences?.trim() || null,
        suggestedAutonomy: parsed.data.expectedAutonomy || 3,
      },
    });
    sourceActivityId = createdAct.id;
  }

  const item = await prisma.onboardingItem.create({
    data: {
      phaseId: parsed.data.phaseId,
      sourceActivityId,
      title: parsed.data.title.trim(),
      expectedResult: parsed.data.expectedResult?.trim() || null,
      kpi: parsed.data.kpi?.trim() || null,
      targetValue: parsed.data.targetValue?.trim() || null,
      dueDate: parsed.data.dueDate?.trim() || null,
      verificationMethod: parsed.data.verificationMethod?.trim() || null,
      evidences: parsed.data.evidences?.trim() || null,
      documentResources: parsed.data.documentResources?.trim() || null,
      notes: parsed.data.notes?.trim() || null,
      expectedAutonomy: parsed.data.expectedAutonomy || 3,
      priority: parsed.data.priority || 'MEDIA',
    },
  });

  return NextResponse.json({ item }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const body = await req.json();
  const { itemId, ...fields } = body;
  if (!itemId) return NextResponse.json({ error: 'itemId richiesto' }, { status: 400 });

  const item = await prisma.onboardingItem.update({
    where: { id: itemId },
    data: {
      title: fields.title,
      expectedResult: fields.expectedResult,
      kpi: fields.kpi,
      targetValue: fields.targetValue,
      dueDate: fields.dueDate,
      verificationMethod: fields.verificationMethod,
      outcome: fields.outcome,
      evidences: fields.evidences,
      documentResources: fields.documentResources,
      notes: fields.notes,
      expectedAutonomy: fields.expectedAutonomy ? Number(fields.expectedAutonomy) : undefined,
      achievedAutonomy: fields.achievedAutonomy ? Number(fields.achievedAutonomy) : undefined,
      selfEvaluation: fields.selfEvaluation,
      managerEvaluation: fields.managerEvaluation,
      hrValidation: fields.hrValidation,
      priority: fields.priority,
    },
  });

  return NextResponse.json({ item });
}

export async function DELETE(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const itemId = req.nextUrl.searchParams.get('itemId');
  if (!itemId) return NextResponse.json({ error: 'itemId richiesto' }, { status: 400 });

  await prisma.onboardingItem.delete({ where: { id: itemId } });
  return NextResponse.json({ ok: true });
}
