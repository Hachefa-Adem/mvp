import { BadRequestException, Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards, UseInterceptors, UploadedFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { existsSync,mkdirSync } from 'fs';
import { ApiTags } from '@nestjs/swagger';
import { IncidentsService } from './incidents.service';
import { CreateIncidentDto, UpdateIncidentDto } from './dto';
import { JwtGuard } from '../auth/jwt.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('incidents')
@Controller('api/incidents')
export class IncidentsController {
  constructor(private readonly incidents: IncidentsService, private readonly prisma:PrismaService) {}
  @Get() list(@Query('page') page = '1', @Query('limit') limit = '20') { return this.incidents.list(+page, +limit); }
  @Get(':id') get(@Param('id') id: string) { return this.incidents.get(id); }
  @Post() @UseGuards(JwtGuard,RolesGuard) @Roles('ADMIN','OPERATOR') create(@Body() body: CreateIncidentDto) { return this.incidents.create(body); }
  @Patch(':id') @UseGuards(JwtGuard,RolesGuard) @Roles('ADMIN','OPERATOR') update(@Param('id') id: string, @Body() body: UpdateIncidentDto) { return this.incidents.update(id, body); }
  @Delete(':id') @UseGuards(JwtGuard,RolesGuard) @Roles('ADMIN') archive(@Param('id') id: string) { return this.incidents.archive(id); }
  @Get(':id/history') history(@Param('id') id: string) { return this.incidents.history(id); }
  @Get('nearby/search') nearby(@Query('lat') lat: string, @Query('lng') lng: string) { return this.incidents.nearby(+lat, +lng); }
  @Get(':id/duplicates') duplicates(@Param('id') id: string) { return this.incidents.duplicates(id); }
  @Post(':id/images') @UseGuards(JwtGuard,RolesGuard) @Roles('ADMIN','OPERATOR')
  @UseInterceptors(FileInterceptor('file',{storage:diskStorage({destination:(req,file,cb)=>{const dir='/app/uploads/incidents';if(!existsSync(dir))mkdirSync(dir,{recursive:true});cb(null,dir)},filename:(req,file,cb)=>cb(null,`${Date.now()}-${Math.random().toString(36).slice(2)}${extname(file.originalname)}`)}),limits:{fileSize:10*1024*1024},fileFilter:(req,file,cb)=>['image/jpeg','image/png','image/webp'].includes(file.mimetype)?cb(null,true):cb(new BadRequestException('Unsupported image type'),false)}))
  async upload(@Param('id') id:string,@UploadedFile() file:any){
    if(!file)throw new BadRequestException('Image file required');
    if(process.env.CITY_DATA_MODE==='database'){
      const incident=await this.prisma.incident.findUnique({where:{publicId:id}});
      if(!incident)throw new BadRequestException('Incident not found');
      await this.prisma.incidentImage.create({data:{incidentId:incident.id,url:`/uploads/incidents/${file.filename}`,mimeType:file.mimetype}});
    }
    return {filename:file.filename,url:`/uploads/incidents/${file.filename}`,mimeType:file.mimetype};
  }
}
