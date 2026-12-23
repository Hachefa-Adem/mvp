import { Module } from '@nestjs/common';
import { OperationsController } from './operations.controller';
import { AuthModule } from '../auth/auth.module';

@Module({imports:[AuthModule],controllers:[OperationsController]})
export class OperationsModule {}
