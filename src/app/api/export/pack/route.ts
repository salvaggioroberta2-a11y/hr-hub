import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

const PROMPT_TEMPLATES: Record<string, string> = {
  ONBOARDING:
    'Utilizza esclusivamente le informazioni contenute nel pacchetto Onboarding allegato. Predisponi gli obiettivi individuali relativi al periodo indicato, mantenendo invariati attività, risultati attesi, KPI, scadenze e livelli di autonomia approvati dall’area HR. Non aggiungere obiettivi non presenti nella scheda. Segnala eventuali informazioni mancanti e presenta una proposta verificabile prima della pubblicazione.',
  PERFORMANCE_REVIEW:
    'Utilizza esclusivamente gli obiettivi e i KPI approvati nel Performance Review Pack allegato. Predisponi la scheda di autovalutazione e la scheda per il responsabile mantenendo coerenza con le scale di valutazione indicate. Non inventare criteri non presenti.',
  COMPETENCY:
    'Utilizza esclusivamente le competenze selezionate nel Competency Pack allegato. Predisponi le relative definizioni, i cinque livelli di padronanza, le aspettative comportamentali e i livelli richiesti individuali. Non aggiungere automaticamente altre competenze associate al ruolo.',
  SKILL_MATRIX:
    'Analizza esclusivamente i dati della Skill Matrix allegata. Evidenzia i gap documentati (Livello richiesto − Livello attuale) senza inferire valutazioni per competenze marcate come Non valutato o Non applicabile.',
  FEEDBACK:
    'Formula una proposta di feedback professionale basata esclusivamente sui risultati, sulle valutazioni e sulle evidenze documentate nel Feedback Pack allegato. Distingui i punti di forza dalle aree di sviluppo. Evita giudizi sulla personalità, affermazioni non documentate e interpretazioni arbitrarie. Proponi azioni concrete e verificabili.',
  DEVELOPMENT_PLAN:
    'Utilizza esclusivamente i gap documentati e gli obiettivi del Development Plan Pack allegato per predisporre gli obiettivi di crescita e le azioni formative su Factorial.',
};

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });

  const { packType, companyId, personId } = await req.json();
  if (!packType || !PROMPT_TEMPLATES[packType]) {
    return NextResponse.json({ error: 'Tipologia pacchetto non valida' }, { status: 400 });
  }

  const company = companyId
    ? await prisma.company.findUnique({ where: { id: companyId }, select: { id: true, name: true } })
    : null;

  if (personId) {
    const person = await prisma.person.findUnique({
      where: { id: personId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        roleTitle: true,
        seniority: true,
      },
    });

    if (!person) {
      return NextResponse.json({ error: 'Persona non trovata' }, { status: 404 });
    }

    const [onboardingPlans, skillMatrices, developmentPlans] = await Promise.all([
      prisma.onboardingPlan.findMany({
        where: { personId },
        include: { phases: { include: { items: true }, orderBy: { period: 'asc' } } },
      }),
      prisma.skillMatrix.findMany({
        where: { personId },
        include: { items: true },
      }),
      prisma.developmentPlan.findMany({
        where: { personId },
        include: { actions: true },
      }),
    ]);

    const fullName = `${person.firstName} ${person.lastName}`;
    const jsonPayload = {
      schemaVersion: '2.0',
      generatedAt: new Date().toISOString(),
      packType,
      company: company?.name || 'N/D',
      person,
      onboardingPlans,
      skillMatrices,
      developmentPlans,
      note: 'Esportazione individuale AI-Ready. Contiene solo dati approvati della persona selezionata.',
    };

    const markdown = `# Factorial One Export Pack — ${packType}\n\n- **Persona:** ${fullName} (${person.roleTitle || 'Ruolo N/D'})\n- **Azienda:** ${jsonPayload.company}\n- **Data generazione:** ${jsonPayload.generatedAt}\n- **Versione schema:** 2.0\n\n## Riepilogo Individuale\n- Schede Onboarding: ${onboardingPlans.length}\n- Skill Matrix: ${skillMatrices.length}\n- Piani di Sviluppo (PDI): ${developmentPlans.length}\n`;

    const prompt = `Persona interessata: ${fullName} (${person.roleTitle || 'Ruolo non specificato'}, ${company?.name || ''}).\n\n${PROMPT_TEMPLATES[packType]}`;

    return NextResponse.json({ packType, prompt, markdown, json: jsonPayload });
  }

  const [peopleCount, competenciesCount, plansCount, matricesCount] = await Promise.all([
    prisma.person.count({ where: companyId ? { companyId } : undefined }),
    prisma.competency.count(),
    prisma.onboardingPlan.count({ where: companyId ? { companyId } : undefined }),
    prisma.skillMatrix.count({ where: companyId ? { companyId } : undefined }),
  ]);

  const jsonPayload = {
    schemaVersion: '2.0',
    generatedAt: new Date().toISOString(),
    packType,
    company: company?.name || 'Tutte le aziende autorizzate',
    summary: { peopleCount, competenciesCount, onboardingPlans: plansCount, skillMatrices: matricesCount },
    note: 'Esportazione strutturata AI-Ready. Contiene solo dati approvati.',
  };

  const markdown = `# Factorial One Export Pack — ${packType}\n\n- **Azienda:** ${jsonPayload.company}\n- **Data generazione:** ${jsonPayload.generatedAt}\n- **Versione schema:** 2.0\n\n## Riepilogo Dati\n- Persone in anagrafica: ${peopleCount}\n- Competenze in libreria: ${competenciesCount}\n- Schede Onboarding: ${plansCount}\n- Skill Matrix: ${matricesCount}\n`;

  return NextResponse.json({
    packType,
    prompt: PROMPT_TEMPLATES[packType],
    markdown,
    json: jsonPayload,
  });
}
