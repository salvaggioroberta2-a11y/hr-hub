import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getAuthorizedCompanyIds, getSessionUser } from '@/lib/auth';

const createResourceSchema = z.object({
  companyId: z.string().nullable().optional(),
  title: z.string().min(2, 'Titolo risorsa richiesto'),
  category: z.string().optional(),
  description: z.string().optional(),
  urlOrPath: z.string().min(1, 'URL o percorso richiesto'),
  version: z.string().optional(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const allowed = await getAuthorizedCompanyIds(user);
  const where: Record<string, unknown> = {};
  if (allowed !== 'ALL') {
    where.OR = [{ companyId: { in: allowed } }, { companyId: null }];
  }

  const resources = await prisma.documentResource.findMany({
    where,
    orderBy: { title: 'asc' },
  });

  return NextResponse.json({ resources });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const body = await req.json();
  const parsed = createResourceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Dati non validi' },
      { status: 400 }
    );
  }

  const resource = await prisma.documentResource.create({
    data: {
      companyId: parsed.data.companyId || null,
      title: parsed.data.title.trim(),
      category: parsed.data.category?.trim() || null,
      description: parsed.data.description?.trim() || null,
      urlOrPath: parsed.data.urlOrPath.trim(),
      version: parsed.data.version?.trim() || '1.0',
    },
  });

  return NextResponse.json({ resource }, { status: 201 });
}
