import { IsLatitude, IsLongitude, IsOptional, IsString, Length, Matches } from 'class-validator';

export class MobileReportDto {
  @IsString() @Length(3,160) title:string;
  @IsString() @Length(10,4000) description:string;
  @IsString() @Matches(/^(Roads|Water|Public Lighting|Waste|Infrastructure)$/) category:string;
  @IsLatitude() latitude:number;
  @IsLongitude() longitude:number;
  @IsOptional() @IsString() @Length(1,100) deviceReportId?:string;
}
