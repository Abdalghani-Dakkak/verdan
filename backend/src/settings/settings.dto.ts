import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

const emptyToNull = ({ value }: { value: unknown }) =>
  typeof value === 'string' && value.trim() === '' ? null : value;

export class UpdateSettingsDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  storeName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(300)
  tagline?: string | null;

  @ApiPropertyOptional({ example: '963912345678' })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.replace(/[^\d]/g, '') || null : value,
  )
  @IsString()
  @Matches(/^\d{7,15}$/, { message: 'رقم واتساب يجب أن يكون بالصيغة الدولية (أرقام فقط)' })
  whatsappNumber?: string | null;

  @ApiPropertyOptional({ example: 'username' })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().replace(/^@/, '').replace(/^https?:\/\/t\.me\//, '') || null : value,
  )
  @IsString()
  @Matches(/^[A-Za-z0-9_]{4,32}$/, { message: 'اسم مستخدم تيليغرام غير صالح' })
  telegramUsername?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  whatsappEnabled?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  telegramEnabled?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(300)
  orderGreeting?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(300)
  announcement?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  announcementEnabled?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  shamcashEnabled?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(10)
  currencySymbol?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(10)
  secondaryCurrencySymbol?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(emptyToNull)
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  exchangeRate?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(300)
  instagramUrl?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(300)
  facebookUrl?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(300)
  tiktokUrl?: string | null;
}
