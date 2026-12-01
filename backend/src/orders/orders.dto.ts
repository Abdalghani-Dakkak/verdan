import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { PaginationQueryDto } from '../common/query.dto.js';
import { FULFILLMENT_STATUSES, PAYMENT_STATUSES } from './order.entity.js';
import type { FulfillmentStatus, PaymentStatus } from './order.entity.js';

export class OrderItemInputDto {
  @ApiProperty()
  @IsUUID()
  productId: string;

  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(99)
  quantity: number;
}

export class OrderCustomerDto {
  @ApiProperty({ example: 'أحمد محمد' })
  @IsString()
  @MinLength(2, { message: 'يرجى إدخال الاسم' })
  @MaxLength(120)
  name: string;

  @ApiProperty({ example: '0912345678' })
  @IsString()
  @Matches(/^[+\d\s()-]{7,20}$/, { message: 'يرجى إدخال رقم هاتف صحيح' })
  phone: string;

  @ApiProperty({ example: 'دمشق' })
  @IsString()
  @MinLength(1, { message: 'يرجى إدخال المدينة' })
  @MaxLength(80)
  city: string;

  @ApiProperty({ example: 'المزة، شارع الجلاء' })
  @IsString()
  @MinLength(4, { message: 'يرجى إدخال العنوان بالتفصيل' })
  @MaxLength(300)
  address: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

export class CreateShamCashOrderDto {
  @ApiProperty({ type: [OrderItemInputDto] })
  @IsArray()
  @ArrayMinSize(1, { message: 'السلة فارغة' })
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => OrderItemInputDto)
  items: OrderItemInputDto[];

  @ApiProperty({ type: OrderCustomerDto })
  @ValidateNested()
  @Type(() => OrderCustomerDto)
  customer: OrderCustomerDto;
}

export class VerifyPaymentDto {
  @ApiProperty({ example: '8312431', description: 'Transaction number shown in the ShamCash app' })
  @IsString()
  @Matches(/^\d{3,20}$/, { message: 'رقم العملية يتكوّن من أرقام فقط' })
  transactionId: string;
}

export class OrdersQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: PAYMENT_STATUSES })
  @IsOptional()
  @IsIn(PAYMENT_STATUSES)
  paymentStatus?: PaymentStatus;

  @ApiPropertyOptional({ enum: FULFILLMENT_STATUSES })
  @IsOptional()
  @IsIn(FULFILLMENT_STATUSES)
  fulfillmentStatus?: FulfillmentStatus;
}

export class UpdateOrderDto {
  @ApiProperty({ enum: FULFILLMENT_STATUSES })
  @IsIn(FULFILLMENT_STATUSES)
  fulfillmentStatus: FulfillmentStatus;
}
