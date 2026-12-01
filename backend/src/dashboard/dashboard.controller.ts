import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Category } from '../categories/category.entity.js';
import { Product } from '../products/product.entity.js';
import { Video } from '../videos/video.entity.js';

@ApiTags('admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('admin/stats')
export class DashboardController {
  constructor(
    @InjectRepository(Product) private readonly products: Repository<Product>,
    @InjectRepository(Video) private readonly videos: Repository<Video>,
    @InjectRepository(Category) private readonly categories: Repository<Category>,
  ) {}

  @Get()
  async stats() {
    const [
      productsTotal,
      productsPublished,
      productsFeatured,
      productsOutOfStock,
      videosTotal,
      videosPublished,
      videosShowcase,
      categoriesTotal,
      latestProducts,
      latestVideos,
    ] = await Promise.all([
      this.products.count(),
      this.products.countBy({ isPublished: true }),
      this.products.countBy({ isFeatured: true }),
      this.products.countBy({ stock: 0 }),
      this.videos.count(),
      this.videos.countBy({ isPublished: true }),
      this.videos.countBy({ isShowcase: true }),
      this.categories.count(),
      this.products.find({ order: { createdAt: 'DESC' }, take: 5, relations: { category: true } }),
      this.videos.find({ order: { createdAt: 'DESC' }, take: 4, relations: { product: true } }),
    ]);

    return {
      products: {
        total: productsTotal,
        published: productsPublished,
        featured: productsFeatured,
        outOfStock: productsOutOfStock,
      },
      videos: { total: videosTotal, published: videosPublished, showcase: videosShowcase },
      categories: { total: categoriesTotal },
      latestProducts,
      latestVideos,
    };
  }
}
