import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Product } from '../products/product.entity.js';
import { SettingsModule } from '../settings/settings.module.js';
import { ShamCashService } from '../shamcash/shamcash.service.js';
import { Order } from './order.entity.js';
import { AdminOrdersController, OrdersController, ShamCashWebhookController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Order, Product]), SettingsModule],
  controllers: [OrdersController, ShamCashWebhookController, AdminOrdersController],
  providers: [OrdersService, ShamCashService],
})
export class OrdersModule {}
