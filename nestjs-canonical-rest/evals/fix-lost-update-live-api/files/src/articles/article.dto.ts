import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Length, Max, Min } from 'class-validator';

export class CreateArticleDto {
  @IsString() @Length(1, 200) title!: string;
  @IsString() body!: string;
}

export class UpdateArticleDto {
  @IsOptional() @IsString() @Length(1, 200) title?: string;
  @IsOptional() @IsString() body?: string;
  @IsOptional() @IsIn(['draft', 'published']) status?: 'draft' | 'published';
}

export class ListArticlesDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) limit = 20;
}
