import { Type } from 'class-transformer';
import { IsArray, IsInt, IsISO8601, IsOptional, IsString, Length, Min, ValidateNested } from 'class-validator';

export class GuestDto {
  @IsString() @Length(1, 100) name!: string;
  @IsInt() @Min(0) age!: number;
}

export class CreateBookingDto {
  @IsString() @Length(1, 20) room!: string;
  @IsISO8601({ strict: true }) startsAt!: string;
  @IsArray() @ValidateNested({ each: true }) @Type(() => GuestDto) guests!: GuestDto[];
}

export class UpdateBookingDto {
  @IsOptional() @IsString() @Length(1, 20) room?: string;
  @IsOptional() @IsISO8601({ strict: true }) startsAt?: string;
}
