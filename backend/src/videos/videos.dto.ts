import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { PaginationQueryDto, toBoolean } from '../common/query.dto.js';

export class CreateVideoDto {
  @ApiProperty({ example: 'رحلة العود' })
  @IsString()
  @MinLength(2, { message: 'عنوان الفيديو قصير جداً' })
  @MaxLength(160)
  title: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string | null;

  @ApiProperty({ example: '/uploads/videos/example.mp4' })
  @IsString()
  @MinLength(1, { message: 'يجب رفع ملف فيديو' })
  videoUrl: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  posterUrl?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  productId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isShowcase?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  sortOrder?: number;
}

export class UpdateVideoDto extends PartialType(CreateVideoDto) {}

export class VideosQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  productId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  showcase?: boolean;

  @ApiPropertyOptional({ description: 'Admin only' })
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  published?: boolean;
}
