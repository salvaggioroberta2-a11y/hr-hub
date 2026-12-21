import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthorizedCompanyIds, getSessionUser } from '@/lib/auth';

const createSurveySchema = z.object({
  companyId: z.string().min(1),
  title: z.string().min(2),
  category: z.string().min(2),
  description: z.string().optional(),
  isAnonymous: z.boolean().default(true),
  questions: z.array(
    z.object({
      text: z.string().min(2),
      type: z.enum(['RISPOSTA_APERTA', 'LIKERT_5', 'NPS', 'SI_NO']),
    })
  ).min(1),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const allowed = await getAuthorizedCompanyIds(user);
  const surveys = await prisma.survey.findMany({
    where: allowed === 'ALL' ? undefined : { companyId: { in: allowed } },
    include: {
      questions: { orderBy: { sortOrder: 'asc' } },
      _count: { select: { responses: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ surveys });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const body = await req.json();
  const parsed = createSurveySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Dati non validi' }, { status: 400 });
  }

  const publicToken = randomBytes(12).toString('hex');
  const survey = await prisma.survey.create({
    data: {
      companyId: parsed.data.companyId,
      title: parsed.data.title.trim(),
      category: parsed.data.category.trim(),
      description: parsed.data.description?.trim() || null,
      isAnonymous: parsed.data.isAnonymous,
      minResponsesThreshold: 5,
      publicToken,
      questions: {
        create: parsed.data.questions.map((q, idx) => ({
          text: q.text.trim(),
          type: q.type,
          sortOrder: idx,
        })),
      },
    },
    include: { questions: true },
  });

  return NextResponse.json({ survey }, { status: 201 });
}
