import { Module } from '@nestjs/common';
import { IncidentsController } from './incidents.controller';
import { IncidentsService } from './incidents.service';
import { AuthModule } from '../auth/auth.module';
import { MobileController } from './mobile.controller';

@Module({ imports:[AuthModule], controllers: [IncidentsController,MobileController], providers: [IncidentsService] })
export class IncidentsModule {}
