import { Body, Controller, Get, Headers, Post, UnauthorizedException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';

@ApiTags('auth')
@Controller('api/auth')
export class AuthController {
  constructor(private auth:AuthService){}
  @Post('register') register(@Body() body:any){return this.auth.register(body);}
  @Post('login') login(@Body() body:any){return this.auth.login(body);}
  @Post('refresh') refresh(@Body('refreshToken') refreshToken:string){return this.auth.refresh(refreshToken);}
  @Post('logout') logout(){return {loggedOut:true};}
  @Get('me') me(@Headers('authorization') authorization?:string){return this.auth.meFromAuthorization(authorization);}
}
