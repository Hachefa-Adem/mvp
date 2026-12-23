import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuthService {
  private users:any[]=[{id:'user-1',email:'admin@city.local',name:'City Administrator',role:'ADMIN',passwordHash:bcrypt.hashSync('change-me',10)}];
  constructor(private jwt:JwtService,private readonly prisma:PrismaService){}
  async register(body:any){
    if(process.env.CITY_DATA_MODE==='database'){
      const existing=await this.prisma.user.findUnique({where:{email:body.email}});
      if(existing)throw new UnauthorizedException('Email already registered');
      let role=await this.prisma.role.findUnique({where:{name:'OPERATOR'}});
      if(!role)role=await this.prisma.role.create({data:{name:'OPERATOR'}});
      const user=await this.prisma.user.create({data:{email:body.email,name:body.name||body.email,passwordHash:await bcrypt.hash(body.password,10),roleId:role.id},include:{role:true}});
      return {id:user.id,email:user.email,name:user.name,role:user.role.name};
    }
    const passwordHash=await bcrypt.hash(body.password,10);const user={id:`user-${this.users.length+1}`,email:body.email,name:body.name||body.email,role:'OPERATOR',passwordHash};this.users.push(user);return this.sanitize(user);
  }
  async login(body:any){
    if(process.env.CITY_DATA_MODE==='database'){
      const user=await this.prisma.user.findUnique({where:{email:body.email},include:{role:true}});
      if(!user||!await bcrypt.compare(body.password,user.passwordHash))throw new UnauthorizedException('Invalid credentials');
      const safe={id:user.id,email:user.email,name:user.name,role:user.role.name};const payload={sub:user.id,email:user.email,role:user.role.name};
      return {accessToken:this.jwt.sign(payload),refreshToken:this.jwt.sign(payload,{expiresIn:'7d'}),user:safe};
    }
    const user=this.users.find(x=>x.email===body.email);if(!user||!await bcrypt.compare(body.password,user.passwordHash))throw new UnauthorizedException('Invalid credentials');const payload={sub:user.id,email:user.email,role:user.role};return {accessToken:this.jwt.sign(payload),refreshToken:this.jwt.sign(payload,{expiresIn:'7d'}),user:this.sanitize(user)};
  }
  async refresh(refreshToken?:string){
    if(!refreshToken) throw new UnauthorizedException('Refresh token required');
    try {
      const payload=this.jwt.verify(refreshToken);
      if(process.env.CITY_DATA_MODE==='database'){
        const user=await this.prisma.user.findUnique({where:{id:payload.sub},include:{role:true}});
        if(!user) throw new UnauthorizedException('Invalid refresh token');
        const next={sub:user.id,email:user.email,role:user.role.name};
        return {accessToken:this.jwt.sign(next),refreshToken:this.jwt.sign(next,{expiresIn:'7d'}),user:{id:user.id,email:user.email,name:user.name,role:user.role.name}};
      }
      const user=this.users.find(x=>x.id===payload.sub);
      if(!user) throw new UnauthorizedException('Invalid refresh token');
      const next={sub:user.id,email:user.email,role:user.role};
      return {accessToken:this.jwt.sign(next),refreshToken:this.jwt.sign(next,{expiresIn:'7d'}),user:this.sanitize(user)};
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }
  sanitize(user:any){const {passwordHash,...safe}=user;return safe;}
  me(email:string){const user=this.users.find(x=>x.email===email);return user?this.sanitize(user):null;}
  async meFromAuthorization(authorization?:string){
    if(!authorization?.startsWith('Bearer ')) throw new UnauthorizedException();
    try {
      const payload=this.jwt.verify(authorization.slice(7));
      if(process.env.CITY_DATA_MODE==='database'){
        const user=await this.prisma.user.findUnique({where:{email:payload.email},include:{role:true}});
        return user?{id:user.id,email:user.email,name:user.name,role:user.role.name}:null;
      }
      return this.me(payload.email);
    } catch {
      throw new UnauthorizedException('Invalid or expired access token');
    }
  }
}
