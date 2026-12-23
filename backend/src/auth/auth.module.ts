import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtGuard } from './jwt.guard';
import { RolesGuard } from './roles.guard';

@Module({
  imports:[JwtModule.register({secret:process.env.JWT_SECRET||'development-only-secret',signOptions:{expiresIn:'15m'}})],
  controllers:[AuthController], providers:[AuthService,JwtGuard,RolesGuard], exports:[AuthService,JwtGuard,RolesGuard,JwtModule]
})
export class AuthModule {}
