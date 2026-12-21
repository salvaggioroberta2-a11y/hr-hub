import { prisma } from './prisma';
import { hashPassword } from './auth';

export async function ensureInitialSeed() {
  const userCount = await prisma.hrUser.count();
  if (userCount === 0) {
    const passwordHash = await hashPassword('AdminHR2026!');
    await prisma.hrUser.create({
      data: {
        email: 'admin@hrhub.local',
        name: 'Super Admin HR',
        passwordHash,
        role: 'SUPER_ADMIN_HR',
        isActive: true,
      },
    });
  }

  const companyCount = await prisma.company.count();
  if (companyCount === 0) {
    const company = await prisma.company.create({
      data: {
        name: 'Azienda Demo S.r.l.',
        legalName: 'Azienda Demo S.r.l.',
        primaryColor: '#0f172a',
        secondaryColor: '#2563eb',
        aiEnabled: true,
      },
    });

    await prisma.department.createMany({
      data: [
        { companyId: company.id, name: 'Risorse Umane' },
        { companyId: company.id, name: 'Amministrazione e Segreteria' },
        { companyId: company.id, name: 'Produzione Digitale' },
      ],
    });

    await prisma.location.create({
      data: { companyId: company.id, name: 'Sede Centrale', address: 'Milano' },
    });
  }
}
