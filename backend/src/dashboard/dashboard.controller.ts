import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('api/dashboard')
export class DashboardController {
  constructor(private readonly prisma:PrismaService){}

  @Get('statistics')
  async statistics() {
    if(process.env.CITY_DATA_MODE==='database'){
      const [total,pending,inProgress,resolved,highPriority]=await Promise.all([
        this.prisma.incident.count(),
        this.prisma.incident.count({where:{status:'PENDING'}}),
        this.prisma.incident.count({where:{status:'IN_PROGRESS'}}),
        this.prisma.incident.count({where:{status:'RESOLVED'}}),
        this.prisma.incident.count({where:{priority:{in:['HIGH','CRITICAL']}}}),
      ]);
      return {total,pending,inProgress,resolved,highPriority,averageResolutionHours:null,source:'database'};
    }
    return {total:128,pending:34,inProgress:41,resolved:53,highPriority:18,averageResolutionHours:46,source:'development-fallback'};
  }
  @Get('trends')
  async trends() {
    if(process.env.CITY_DATA_MODE==='database'){
      const rows=await this.prisma.$queryRaw<Array<{period:string;count:bigint}>>`
        SELECT to_char("createdAt",'Mon') AS period, count(*)::bigint AS count
        FROM "Incident" GROUP BY 1, date_trunc('month',"createdAt")
        ORDER BY date_trunc('month',"createdAt") DESC LIMIT 6`;
      return rows.reverse().map(row=>({period:row.period,count:Number(row.count)}));
    }
    return [{period:'Jul',count:18},{period:'Aug',count:24},{period:'Sep',count:21},{period:'Oct',count:29},{period:'Nov',count:31},{period:'Dec',count:26}];
  }
  @Get('categories') async categories() {
    if(process.env.CITY_DATA_MODE==='database'){
      const rows=await this.prisma.incidentCategory.findMany({include:{_count:{select:{incidents:true}}},orderBy:{name:'asc'}});
      return rows.map(row=>({name:row.name,count:row._count.incidents}));
    }
    return [{name:'Roads',count:38},{name:'Water',count:27},{name:'Public Lighting',count:22},{name:'Waste',count:19},{name:'Infrastructure',count:12}];
  }
}
