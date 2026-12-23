import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { InterventionStatus, Priority } from '@prisma/client';
import { ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { JwtGuard } from '../auth/jwt.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

const interventions:any[]=[{id:'INT-501',incidentId:'INC-1001',teamId:'TEAM-1',status:'ASSIGNED',priority:'HIGH',deadline:'2026-12-24T18:00:00Z'}];
const teams:any[]=[{id:'TEAM-1',name:'Road Maintenance Alpha',specialization:'Roads',members:[{id:'u2',name:'Sam Road'}]},{id:'TEAM-2',name:'Public Utilities',specialization:'Water and infrastructure',members:[{id:'u3',name:'Lee Pipes'}]}];

@ApiTags('operations')
@Controller('api')
export class OperationsController {
  constructor(private readonly prisma:PrismaService){}

  @Get('interventions')
  async interventionsList(){
    if(process.env.CITY_DATA_MODE==='database'){
      const rows=await this.prisma.interventionTask.findMany({include:{incident:true,team:{include:{members:{include:{user:true}}}}},orderBy:{createdAt:'desc'}});
      return rows.map(row=>({id:row.id,incidentId:row.incident.publicId,teamId:row.teamId,status:row.status,priority:row.priority,deadline:row.deadline}));
    }
    return interventions;
  }
  @Post('interventions')
  @UseGuards(JwtGuard,RolesGuard) @Roles('ADMIN','OPERATOR')
  async interventionCreate(@Body() body:any){
    if(process.env.CITY_DATA_MODE==='database'){
      const incident=await this.prisma.incident.findUnique({where:{publicId:body.incidentId}});
      if(!incident) return {error:'Incident not found'};
      const status=(body.status||'PENDING').toUpperCase().replace(/ /g,'_') as InterventionStatus;
      const priority=(body.priority||'MEDIUM').toUpperCase() as Priority;
      return this.prisma.interventionTask.create({data:{incidentId:incident.id,teamId:body.teamId||null,status,priority,deadline:body.deadline?new Date(body.deadline):null}});
    }
    const item={id:`INT-${500+interventions.length+1}`,status:'PENDING',priority:'MEDIUM',...body};interventions.push(item);return item;
  }
  @Patch('interventions/:id')
  @UseGuards(JwtGuard,RolesGuard) @Roles('ADMIN','OPERATOR')
  async interventionUpdate(@Param('id') id:string,@Body() body:any){
    if(process.env.CITY_DATA_MODE==='database'){
      const data:{status?:InterventionStatus;priority?:Priority;teamId?:string|null;deadline?:Date|null}={}
      if(body.status!==undefined)data.status=body.status.toUpperCase().replace(/ /g,'_') as InterventionStatus;
      if(body.priority!==undefined)data.priority=body.priority.toUpperCase() as Priority;
      if(body.teamId!==undefined)data.teamId=body.teamId||null;
      if(body.deadline!==undefined)data.deadline=body.deadline?new Date(body.deadline):null;
      return this.prisma.interventionTask.update({where:{id},data});
    }
    const i=interventions.findIndex(x=>x.id===id);if(i>=0)interventions[i]={...interventions[i],...body};return interventions[i]||{error:'Not found'};
  }
  @Get('teams')
  async teamsList(){
    if(process.env.CITY_DATA_MODE==='database')return this.prisma.team.findMany({include:{members:{include:{user:true}},interventions:true}});
    return teams;
  }
  @Post('teams')
  @UseGuards(JwtGuard,RolesGuard) @Roles('ADMIN')
  async teamCreate(@Body() body:any){
    if(process.env.CITY_DATA_MODE==='database')return this.prisma.team.create({data:{name:body.name,specialization:body.specialization||''}});
    const item={id:`TEAM-${teams.length+1}`,members:[],...body};teams.push(item);return item;
  }
  @Patch('teams/:id')
  @UseGuards(JwtGuard,RolesGuard) @Roles('ADMIN')
  async teamUpdate(@Param('id') id:string,@Body() body:any){
    if(process.env.CITY_DATA_MODE==='database')return this.prisma.team.update({where:{id},data:{name:body.name,specialization:body.specialization}});
    const i=teams.findIndex(x=>x.id===id);if(i>=0)teams[i]={...teams[i],...body};return teams[i]||{error:'Not found'};
  }
  @Post('teams/:id/members')
  @UseGuards(JwtGuard,RolesGuard) @Roles('ADMIN')
  async teamAddMember(@Param('id') teamId:string,@Body() body:{userId:string}) {
    return this.prisma.teamMember.create({data:{teamId,userId:body.userId}});
  }
  @Delete('teams/:id/members/:memberId')
  @UseGuards(JwtGuard,RolesGuard) @Roles('ADMIN')
  async teamRemoveMember(@Param('id') teamId:string,@Param('memberId') memberId:string) {
    await this.prisma.teamMember.deleteMany({where:{teamId,userId:memberId}});
    return {removed:true,userId:memberId};
  }
  @Get('notifications') notifications(){return [{id:'N-1',title:'High-priority report',body:'A new critical incident requires review.',read:false}];}
  @Post('notifications/:id/read') notificationRead(){return {read:true};}
  @Get('admin/users')
  @UseGuards(JwtGuard,RolesGuard) @Roles('ADMIN')
  async adminUsers(){return this.prisma.user.findMany({select:{id:true,email:true,name:true,role:{select:{id:true,name:true}}},orderBy:{name:'asc'}});}
  @Get('admin/roles')
  @UseGuards(JwtGuard,RolesGuard) @Roles('ADMIN')
  adminRoles(){return this.prisma.role.findMany({include:{_count:{select:{users:true}}},orderBy:{name:'asc'}});}
  @Get('admin/activity')
  @UseGuards(JwtGuard,RolesGuard) @Roles('ADMIN')
  adminActivity(){return this.prisma.activityLog.findMany({orderBy:{createdAt:'desc'},take:100});}
}
