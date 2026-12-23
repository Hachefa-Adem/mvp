import { BadRequestException, Body, Controller, Param, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { existsSync,mkdirSync } from 'fs';
import { ApiTags } from '@nestjs/swagger';
import { MobileReportDto } from './mobile.dto';
import { IncidentsService } from './incidents.service';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('mobile-api')
@Controller('api/mobile')
export class MobileController {
  constructor(private readonly incidents:IncidentsService,private readonly prisma:PrismaService){}

  @Post('reports')
  submitReport(@Body() body:MobileReportDto){
    return this.incidents.create(body);
  }

  @Post('reports/:id/images')
  @UseInterceptors(FileInterceptor('file',{storage:diskStorage({destination:(req,file,cb)=>{const dir='/app/uploads/incidents';if(!existsSync(dir))mkdirSync(dir,{recursive:true});cb(null,dir)},filename:(req,file,cb)=>cb(null,`${Date.now()}-${Math.random().toString(36).slice(2)}${extname(file.originalname)}`)}),limits:{fileSize:10*1024*1024},fileFilter:(req,file,cb)=>['image/jpeg','image/png','image/webp'].includes(file.mimetype)?cb(null,true):cb(new BadRequestException('Unsupported image type'),false)}))
  async uploadReportImage(@Param('id') id:string,@UploadedFile() file:any){
    if(!file)throw new BadRequestException('Image file required');
    const incident=await this.prisma.incident.findUnique({where:{publicId:id}});
    if(!incident)throw new BadRequestException('Incident not found');
    await this.prisma.incidentImage.create({data:{incidentId:incident.id,url:`/uploads/incidents/${file.filename}`,mimeType:file.mimetype}});
    return {filename:file.filename,url:`/uploads/incidents/${file.filename}`,mimeType:file.mimetype};
  }
}
