import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

const addItemSchema = z.object({
  competencyId: z.string().min(1),
  requiredLevel: z.number().int().min(1).max(5).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const { id } = await context.params;
  const body = await req.json();
  const parsed = addItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Dati non validi' }, { status: 400 });
  }

  const item = await prisma.skillMatrixItem.create({
    data: {
      matrixId: id,
      competencyId: parsed.data.competencyId,
      requiredLevel: parsed.data.requiredLevel || 3,
      currentLevel: null, // MAI precompilato
      evaluationState: 'NON_VALUTATO',
    },
  });

  return NextResponse.json({ item }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const body = await req.json();
  const { itemId, referencePeriod, ...fields } = body;
  if (!itemId) return NextResponse.json({ error: 'itemId richiesto' }, { status: 400 });

  const currentLevel =
    fields.currentLevel !== undefined && fields.currentLevel !== null && fields.currentLevel !== ''
      ? Number(fields.currentLevel)
      : null;

  const evaluationState =
    fields.evaluationState || (currentLevel !== null ? 'VALUTATO' : 'NON_VALUTATO');

  const updated = await prisma.skillMatrixItem.update({
    where: { id: itemId },
    data: {
      requiredLevel: fields.requiredLevel ? Number(fields.requiredLevel) : undefined,
      currentLevel,
      evaluationState,
      evidences: fields.evidences,
      notes: fields.notes,
      developmentActions: fields.developmentActions,
      owner: fields.owner,
      dueDate: fields.dueDate,
      priority: fields.priority,
      evaluationSource: fields.evaluationSource || 'Validazione HR',
      evaluatedAt: currentLevel !== null ? new Date() : undefined,
    },
  });

  if (currentLevel !== null) {
    await prisma.evaluationHistory.create({
      data: {
        matrixItemId: updated.id,
        referencePeriod: referencePeriod || 'Periodo corrente',
        requiredLevel: updated.requiredLevel,
        currentLevel: updated.currentLevel,
        evaluationState: updated.evaluationState,
        evidences: updated.evidences,
        evaluationSource: updated.evaluationSource,
      },
    });
  }

  return NextResponse.json({ item: updated });
}

export async function DELETE(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const itemId = req.nextUrl.searchParams.get('itemId');
  if (!itemId) return NextResponse.json({ error: 'itemId richiesto' }, { status: 400 });

  await prisma.skillMatrixItem.delete({ where: { id: itemId } });
  return NextResponse.json({ ok: true });
}
