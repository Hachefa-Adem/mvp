import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
const prisma = new PrismaClient();
async function main() {
  const adminRole=await prisma.role.upsert({where:{name:'ADMIN'},update:{},create:{name:'ADMIN'}});
  await prisma.user.upsert({where:{email:'admin@city.local'},update:{passwordHash:bcrypt.hashSync('change-me',10)},create:{email:'admin@city.local',passwordHash:bcrypt.hashSync('change-me',10),name:'CITY Administrator',roleId:adminRole.id}});
  for (const name of ['Roads','Water','Public Lighting','Waste','Infrastructure']) await prisma.incidentCategory.upsert({where:{name},update:{},create:{name}});
  await prisma.interventionTask.deleteMany();
  await prisma.incidentHistory.deleteMany();
  await prisma.incidentImage.deleteMany();
  await prisma.aIAnalysisResult.deleteMany();
  await prisma.teamMember.deleteMany();
  await prisma.team.deleteMany();
  await prisma.incident.deleteMany();

  const incidents=[
    {publicId:'ALG-001',title:'Nid-de-poule dangereux',description:'Nid-de-poule profond bloquant une voie au centre-ville.',category:'Roads',status:'PENDING' as const,priority:'HIGH' as const,lat:36.7538,lng:3.0588},
    {publicId:'ALG-002',title:'Fuite d\'eau importante',description:'Fuite continue sur la chaussée avec risque de submersion.',category:'Water',status:'IN_PROGRESS' as const,priority:'CRITICAL' as const,lat:36.7782,lng:3.0448},
    {publicId:'ALG-003',title:'Éclairage public éteint',description:'Plusieurs lampadaires sont hors service depuis plusieurs nuits.',category:'Public Lighting',status:'UNDER_REVIEW' as const,priority:'MEDIUM' as const,lat:36.7421,lng:3.0865},
    {publicId:'ALG-004',title:'Déchets sauvages',description:'Accumulation de déchets près d\'un arrêt de transport.',category:'Waste',status:'PENDING' as const,priority:'MEDIUM' as const,lat:36.7654,lng:3.0211},
    {publicId:'ALG-005',title:'Trottoir endommagé',description:'Dalles instables constituant un danger pour les piétons.',category:'Infrastructure',status:'RESOLVED' as const,priority:'LOW' as const,lat:36.7378,lng:3.0512},
  ];
  for(const item of incidents){
    const category=await prisma.incidentCategory.findUniqueOrThrow({where:{name:item.category}});
    const incident=await prisma.incident.create({data:{publicId:item.publicId,title:item.title,description:item.description,categoryId:category.id,status:item.status,priority:item.priority,latitude:item.lat,longitude:item.lng}});
    await prisma.$executeRaw`UPDATE "Incident" SET location=ST_SetSRID(ST_MakePoint(${item.lng},${item.lat}),4326)::geography WHERE id=${incident.id}`;
    await prisma.incidentHistory.create({data:{incidentId:incident.id,status:item.status,note:'Report demo créé'}});
  }

  const roadTeam=await prisma.team.create({data:{name:'Équipe voirie Alpha',specialization:'Routes'}});
  const waterTeam=await prisma.team.create({data:{name:'Équipe réseaux Hydra',specialization:'Eau'}});
  const lightTeam=await prisma.team.create({data:{name:'Équipe éclairage',specialization:'Éclairage public'}});
  const roadIncident=await prisma.incident.findUniqueOrThrow({where:{publicId:'ALG-001'}});
  const waterIncident=await prisma.incident.findUniqueOrThrow({where:{publicId:'ALG-002'}});
  await prisma.interventionTask.createMany({data:[
    {incidentId:roadIncident.id,teamId:roadTeam.id,status:'ASSIGNED',priority:'HIGH',deadline:new Date('2026-12-28T18:00:00Z')},
    {incidentId:waterIncident.id,teamId:waterTeam.id,status:'IN_PROGRESS',priority:'CRITICAL',deadline:new Date('2026-12-26T12:00:00Z')},
  ]});
  await prisma.team.findUniqueOrThrow({where:{id:lightTeam.id}});
  console.log('CITY demo seed complete');
}
main().finally(()=>prisma.$disconnect());
