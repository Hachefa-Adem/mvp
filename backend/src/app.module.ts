import { Module } from '@nestjs/common';
import { IncidentsModule } from './incidents/incidents.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { HealthController } from './health.controller';
import { AuthModule } from './auth/auth.module';
import { OperationsModule } from './operations/operations.module';
import { PrismaModule } from './prisma/prisma.module';
import { RealtimeModule } from './realtime/realtime.module';

@Module({ imports: [PrismaModule, RealtimeModule, AuthModule, IncidentsModule, DashboardModule, OperationsModule], controllers: [HealthController] })
export class AppModule {}
