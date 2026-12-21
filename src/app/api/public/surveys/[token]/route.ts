import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const survey = await prisma.survey.findUnique({
    where: { publicToken: token },
    include: { questions: { orderBy: { sortOrder: 'asc' } } },
  });

  if (!survey || !survey.isActive) {
    return NextResponse.json({ error: 'Survey non trovata o chiusa' }, { status: 404 });
  }

  return NextResponse.json({
    survey: {
      id: survey.id,
      title: survey.title,
      description: survey.description,
      isAnonymous: survey.isAnonymous,
      questions: survey.questions,
    },
  });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const survey = await prisma.survey.findUnique({ where: { publicToken: token } });

  if (!survey || !survey.isActive) {
    return NextResponse.json({ error: 'Survey non trovata o chiusa' }, { status: 404 });
  }

  const body = await req.json();
  await prisma.surveyResponse.create({
    data: {
      surveyId: survey.id,
      answersJson: JSON.stringify(body.answers || {}),
    },
  });

  return NextResponse.json({ ok: true }, { status: 201 });
}
