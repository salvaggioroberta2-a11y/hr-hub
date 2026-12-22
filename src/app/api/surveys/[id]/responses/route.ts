import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const { id } = await context.params;
  const survey = await prisma.survey.findUnique({
    where: { id },
    include: {
      questions: { orderBy: { sortOrder: 'asc' } },
      responses: { orderBy: { submittedAt: 'desc' } },
    },
  });

  if (!survey) return NextResponse.json({ error: 'Survey non trovata' }, { status: 404 });

  if (survey.isAnonymous && survey.responses.length < survey.minResponsesThreshold) {
    return NextResponse.json({
      locked: true,
      count: survey.responses.length,
      threshold: survey.minResponsesThreshold,
      questions: survey.questions,
      responses: [],
    });
  }

  return NextResponse.json({
    locked: false,
    count: survey.responses.length,
    questions: survey.questions,
    responses: survey.responses.map((r) => ({
      id: r.id,
      submittedAt: r.submittedAt,
      answers: JSON.parse(r.answersJson || '{}'),
    })),
  });
}
