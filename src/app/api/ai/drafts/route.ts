import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

const createDraftSchema = z.object({
  module: z.string().min(2),
  prompt: z.string().min(3),
  companyId: z.string().optional(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const drafts = await prisma.aiDraft.findMany({
    orderBy: { createdAt: 'desc' },
    take: 30,
  });
  return NextResponse.json({ drafts });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const body = await req.json();
  const parsed = createDraftSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Dati non validi' }, { status: 400 });
  }

  // Genera una proposta strutturata in area bozze separata (mai auto-pubblicata)
  const content = `[PROPOSTA AI - ${parsed.data.module} - IN ATTESA DI VALIDAZIONE HR]\n\nRichiesta: ${parsed.data.prompt}\n\nProposta strutturata:\n1. Definire obiettivo/competenza coerente con il contesto aziendale.\n2. Specificare indicatori osservabili, KPI ed evidenze richieste.\n3. Validare i livelli attesi prima di trasferire su scheda individuale o Factorial.\n\nNota: Nessun dato personale è stato inviato a provider esterni senza configurazione.`;

  const draft = await prisma.aiDraft.create({
    data: {
      companyId: parsed.data.companyId || null,
      module: parsed.data.module,
      prompt: parsed.data.prompt,
      content,
      status: 'BOZZA',
    },
  });

  return NextResponse.json({ draft }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const { id, status } = await req.json();
  if (!id || !['APPROVATO', 'RIFIUTATO'].includes(status)) {
    return NextResponse.json({ error: 'Parametri non validi' }, { status: 400 });
  }

  const draft = await prisma.aiDraft.update({
    where: { id },
    data: { status },
  });

  return NextResponse.json({ draft });
}
