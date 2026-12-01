import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category } from '../categories/category.entity.js';
import { Product } from '../products/product.entity.js';
import { UploadsController } from '../uploads/uploads.controller.js';
import { Video } from '../videos/video.entity.js';
import { DashboardController } from './dashboard.controller.js';

@Module({
  imports: [TypeOrmModule.forFeature([Product, Video, Category])],
  controllers: [DashboardController, UploadsController],
})
export class DashboardModule {}
