import { Injectable, NotFoundException } from '@nestjs/common';
import { IncidentStatus, Priority } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';

const seed = [
  { id:'INC-1001', title:'Large pothole on Main Street', category:'Roads', status:'Pending', priority:'High', latitude:36.7538, longitude:3.0588, description:'Deep pothole near pedestrian crossing.', createdAt:'2026-12-20T09:00:00Z', images:[] },
  { id:'INC-1002', title:'Water leak in neighborhood', category:'Water', status:'In Progress', priority:'Critical', latitude:36.7611, longitude:3.0508, description:'Continuous leak at curb.', createdAt:'2026-12-19T14:30:00Z', images:[] },
  { id:'INC-1003', title:'Streetlight out', category:'Public Lighting', status:'Resolved', priority:'Medium', latitude:36.7458, longitude:3.0711, description:'Two adjacent lamps are dark.', createdAt:'2026-12-18T19:10:00Z', images:[] },
];

const statusToEnum:Record<string,IncidentStatus>={Pending:'PENDING','Under Review':'UNDER_REVIEW','In Progress':'IN_PROGRESS',Resolved:'RESOLVED',Archived:'ARCHIVED'};
const enumToStatus:Record<IncidentStatus,string>={PENDING:'Pending',UNDER_REVIEW:'Under Review',IN_PROGRESS:'In Progress',RESOLVED:'Resolved',ARCHIVED:'Archived'};
const priorityToEnum:Record<string,Priority>={Low:'LOW',Medium:'MEDIUM',High:'HIGH',Critical:'CRITICAL'};
const enumToPriority:Record<Priority,string>={LOW:'Low',MEDIUM:'Medium',HIGH:'High',CRITICAL:'Critical'};

@Injectable()
export class IncidentsService {
  private incidents = [...seed];

  constructor(private readonly prisma:PrismaService, private readonly realtime:RealtimeGateway){}

  private databaseEnabled(){return process.env.CITY_DATA_MODE==='database';}

  private async dbList(page:number,limit:number){
    const safeLimit=Math.min(Math.max(limit||20,1),100);
    const safePage=Math.max(page||1,1);
    const [rows,total]=await Promise.all([
      this.prisma.incident.findMany({skip:(safePage-1)*safeLimit,take:safeLimit,orderBy:{createdAt:'desc'},include:{category:true,images:true}}),
      this.prisma.incident.count(),
    ]);
    return {data:rows.map(row=>({...row,id:row.publicId,category:row.category.name,status:enumToStatus[row.status],priority:enumToPriority[row.priority]})),meta:{page:safePage,limit:safeLimit,total}};
  }

  async list(page:number,limit:number){
    if(this.databaseEnabled()) return this.dbList(page,limit);
    const safeLimit=Math.min(Math.max(limit||20,1),100); const safePage=Math.max(page||1,1);
    return {data:this.incidents.slice((safePage-1)*safeLimit,safePage*safeLimit),meta:{page:safePage,limit:safeLimit,total:this.incidents.length}};
  }

  async get(id:string){
    if(this.databaseEnabled()){
      const row=await this.prisma.incident.findUnique({where:{publicId:id},include:{category:true,images:true}});
      if(!row) throw new NotFoundException('Incident not found');
      return {...row,id:row.publicId,category:row.category.name,status:enumToStatus[row.status],priority:enumToPriority[row.priority]};
    }
    const item=this.incidents.find(x=>x.id===id); if(!item) throw new NotFoundException('Incident not found'); return item;
  }

  async create(body:any){
    if(this.databaseEnabled()){
      let category=await this.prisma.incidentCategory.findUnique({where:{name:body.category}});
      if(!category) category=await this.prisma.incidentCategory.create({data:{name:body.category}});
      const id=`INC-${Date.now().toString().slice(-8)}`;
      const status=statusToEnum[body.status||'Pending']||'PENDING';
      const priority=priorityToEnum[body.priority||'Medium']||'MEDIUM';
      const row=await this.prisma.incident.create({data:{publicId:id,title:body.title,description:body.description,categoryId:category.id,status,priority,latitude:Number(body.latitude),longitude:Number(body.longitude)}});
      await this.prisma.$executeRaw`UPDATE "Incident" SET location=ST_SetSRID(ST_MakePoint(${Number(body.longitude)},${Number(body.latitude)}),4326)::geography WHERE id=${row.id}`;
      await this.prisma.incidentHistory.create({data:{incidentId:row.id,status:'PENDING',note:'Report submitted'}});
      try {
        const aiBase=(process.env.CITY_AI_URL||process.env.AI_SERVICE_URL||'http://ai-service:8001').replace(/\/$/, '');
        const aiResponse=await fetch(`${aiBase}/v1/analyze`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({incident_id:id,category_hint:body.category,description:body.description,latitude:Number(body.latitude),longitude:Number(body.longitude)})});
        if(aiResponse.ok){
          const ai:any=await aiResponse.json();
          const recommended=priorityToEnum[ai.severity?.recommended_priority||'Medium']||'MEDIUM';
          await this.prisma.incident.update({where:{id:row.id},data:{priority:recommended}});
          await this.prisma.aIAnalysisResult.create({data:{incidentId:row.id,kind:'initial-report-analysis',payload:ai,modelStatus:ai.model_status||'UNKNOWN'}});
        }
      } catch {}
      const result=await this.get(id); this.realtime.publish('incident.created',result); return result;
    }
    const item={id:`INC-${1000+this.incidents.length+1}`,status:'Pending',priority:'Medium',createdAt:new Date().toISOString(),images:[],...body};this.incidents.push(item);this.realtime.publish('incident.created',item);return item;
  }

  async update(id:string,body:any){
    if(this.databaseEnabled()){
      const existing=await this.prisma.incident.findUnique({where:{publicId:id}});
      if(!existing) throw new NotFoundException('Incident not found');
      const data:{title?:string;description?:string;status?:IncidentStatus;priority?:Priority;latitude?:number;longitude?:number}= {};
      if(body.title!==undefined)data.title=body.title;
      if(body.description!==undefined)data.description=body.description;
      if(body.status!==undefined)data.status=statusToEnum[body.status];
      if(body.priority!==undefined)data.priority=priorityToEnum[body.priority];
      if(body.latitude!==undefined)data.latitude=Number(body.latitude);
      if(body.longitude!==undefined)data.longitude=Number(body.longitude);
      await this.prisma.incident.update({where:{id:existing.id},data});
      if(body.category!==undefined){
        let category=await this.prisma.incidentCategory.findUnique({where:{name:body.category}});
        if(!category)category=await this.prisma.incidentCategory.create({data:{name:body.category}});
        await this.prisma.incident.update({where:{id:existing.id},data:{categoryId:category.id}});
      }
      if(body.status!==undefined)await this.prisma.incidentHistory.create({data:{incidentId:existing.id,status:data.status,note:'Status updated'}});
      const result=await this.get(id);this.realtime.publish('incident.updated',result);return result;
    }
    const i=this.incidents.findIndex(x=>x.id===id);if(i<0)throw new NotFoundException('Incident not found');this.incidents[i]={...this.incidents[i],...body};this.realtime.publish('incident.updated',this.incidents[i]);return this.incidents[i];
  }

  async archive(id:string){
    if(this.databaseEnabled()){await this.update(id,{status:'Archived'});return {archived:true,id};}
    const i=this.incidents.findIndex(x=>x.id===id);if(i<0)throw new NotFoundException('Incident not found');this.incidents.splice(i,1);this.realtime.publish('incident.archived',{id});return {archived:true,id};
  }

  async history(id:string){
    if(this.databaseEnabled()){
      const row=await this.prisma.incident.findUnique({where:{publicId:id},include:{history:{orderBy:{createdAt:'desc'}}}});
      if(!row)throw new NotFoundException('Incident not found');
      return row.history.map(item=>({incidentId:id,status:item.status,note:item.note,timestamp:item.createdAt}));
    }
    await this.get(id);return [{incidentId:id,status:'Pending',timestamp:'2026-12-20T09:00:00Z',note:'Report submitted'}];
  }

  async nearby(lat:number,lng:number){
    if(!Number.isFinite(lat)||!Number.isFinite(lng))return [];
    if(this.databaseEnabled()){
      const rows=await this.prisma.$queryRaw<Array<{publicId:string;title:string;latitude:number;longitude:number;distance_m:number}>>`
        SELECT i."publicId",i.title,i.latitude,i.longitude,
          ST_Distance(i.location,ST_SetSRID(ST_MakePoint(${lng},${lat}),4326)::geography) AS distance_m
        FROM "Incident" i
        WHERE i.location IS NOT NULL AND ST_DWithin(i.location,ST_SetSRID(ST_MakePoint(${lng},${lat}),4326)::geography,5000)
        ORDER BY distance_m LIMIT 100`;
      return rows;
    }
    return this.incidents.filter(x=>Math.hypot(x.latitude-lat,x.longitude-lng)<0.05);
  }

  async duplicates(id:string){await this.get(id);return {incidentId:id,candidates:[],note:'Duplicate analysis fallback; no uncertain report was automatically merged.'};}
}
