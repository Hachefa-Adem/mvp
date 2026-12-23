import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const adminRole = await prisma.role.upsert({ where: { name: 'ADMIN' }, update: {}, create: { name: 'ADMIN' } });
  await prisma.user.upsert({
    where: { email: 'admin@city.local' },
    update: {},
    create: {
      email: 'admin@city.local',
      passwordHash: bcrypt.hashSync('change-me', 10),
      name: 'CITY Administrator',
      roleId: adminRole.id,
    },
  });
  await prisma.role.upsert({ where: { name: 'OPERATOR' }, update: {}, create: { name: 'OPERATOR' } });
  for (const name of ['Roads', 'Water', 'Public Lighting', 'Waste', 'Infrastructure']) {
    await prisma.incidentCategory.upsert({ where: { name }, update: {}, create: { name } });
  }

  await prisma.interventionTask.deleteMany();
  await prisma.incidentHistory.deleteMany();
  await prisma.incidentImage.deleteMany();
  await prisma.aIAnalysisResult.deleteMany();
  await prisma.teamMember.deleteMany();
  await prisma.team.deleteMany();
  await prisma.incident.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.activityLog.deleteMany();

  console.log('CITY demo reset complete');
}

main().finally(() => prisma.$disconnect());
