import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import { ApiBearerAuth, ApiExcludeEndpoint, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { ShamCashService } from '../shamcash/shamcash.service.js';
import { CreateShamCashOrderDto, OrdersQueryDto, UpdateOrderDto, VerifyPaymentDto } from './orders.dto.js';
import { OrdersService } from './orders.service.js';
import type { InvoiceBatch } from './orders.service.js';

@ApiTags('store')
@Controller()
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  /** Whether checkout should offer ShamCash. */
  @Get('payments/shamcash')
  availability() {
    return this.orders.availability();
  }

  /** Creates the order and its ShamCash invoice. Prices are taken from the database. */
  @Post('orders/shamcash')
  create(@Body() dto: CreateShamCashOrderDto) {
    return this.orders.create(dto);
  }

  @Get('orders/:id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.orders.findPublic(id);
  }

  @Post('orders/:id/renew')
  @HttpCode(200)
  renew(@Param('id', ParseUUIDPipe) id: string) {
    return this.orders.renew(id);
  }

  @Post('orders/:id/verify')
  @HttpCode(200)
  verify(@Param('id', ParseUUIDPipe) id: string, @Body() dto: VerifyPaymentDto) {
    return this.orders.verify(id, dto.transactionId);
  }

  /** Only works in ShamCash test mode (no API token, not production). */
  @Post('orders/:id/simulate-payment')
  @HttpCode(200)
  simulate(@Param('id', ParseUUIDPipe) id: string) {
    return this.orders.simulatePayment(id);
  }
}

/**
 * ShamCash callbacks. Register `https://<api host>/api/shamcash` with PUT /v1/webhook;
 * ShamCash appends /invoice and /transactions.
 */
@Controller('shamcash')
export class ShamCashWebhookController {
  constructor(
    private readonly orders: OrdersService,
    private readonly shamcash: ShamCashService,
  ) {}

  @ApiExcludeEndpoint()
  @Post('invoice')
  @HttpCode(204)
  async invoice(@Req() req: RawBodyRequest<Request>, @Headers('x-shamcash-signature') signature?: string) {
    if (!this.shamcash.isValidWebhook(req.rawBody, signature)) throw new UnauthorizedException();
    await this.orders.handleInvoiceWebhook(JSON.parse(req.rawBody!.toString('utf8')) as InvoiceBatch[]);
  }

  /** Raw transfer feed. Orders are settled from invoice updates, so this is only acknowledged. */
  @ApiExcludeEndpoint()
  @Post('transactions')
  @HttpCode(204)
  transactions(@Req() req: RawBodyRequest<Request>, @Headers('x-shamcash-signature') signature?: string) {
    if (!this.shamcash.isValidWebhook(req.rawBody, signature)) throw new UnauthorizedException();
  }
}

@ApiTags('admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('admin')
export class AdminOrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get('payments/shamcash')
  status() {
    return this.orders.adminStatus();
  }

  @Get('orders')
  findMany(@Query() query: OrdersQueryDto) {
    return this.orders.findMany(query);
  }

  @Get('orders/counts')
  counts() {
    return this.orders.counts();
  }

  @Get('orders/:id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.orders.findOneAdmin(id);
  }

  /** Asks ShamCash for the latest payment status right now. */
  @Post('orders/:id/refresh')
  @HttpCode(200)
  refresh(@Param('id', ParseUUIDPipe) id: string) {
    return this.orders.findOneAdmin(id, true);
  }

  @Patch('orders/:id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateOrderDto) {
    return this.orders.update(id, dto);
  }
}
