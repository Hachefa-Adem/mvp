import { IsIn, IsLatitude, IsLongitude, IsOptional, IsString, Length } from 'class-validator';

export class CreateIncidentDto {
  @IsString() @Length(3, 160) title:string;
  @IsString() @Length(10, 4000) description:string;
  @IsString() category:string;
  @IsLatitude() latitude:number;
  @IsLongitude() longitude:number;
  @IsOptional() @IsIn(['Low','Medium','High','Critical']) priority?:string;
}

export class UpdateIncidentDto {
  @IsOptional() @IsString() @Length(3,160) title?:string;
  @IsOptional() @IsString() @Length(10,4000) description?:string;
  @IsOptional() @IsString() category?:string;
  @IsOptional() @IsLatitude() latitude?:number;
  @IsOptional() @IsLongitude() longitude?:number;
  @IsOptional() @IsIn(['Low','Medium','High','Critical']) priority?:string;
  @IsOptional() @IsIn(['Pending','Under Review','In Progress','Resolved','Archived']) status?:string;
}
