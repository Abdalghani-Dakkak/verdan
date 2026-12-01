import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Not, Repository } from 'typeorm';
import { FilesService } from '../common/files.service.js';
import { paginate, toSlug } from '../common/utils.js';
import { Product } from './product.entity.js';
import { CreateProductDto, ProductsQueryDto, UpdateProductDto } from './products.dto.js';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product) private readonly products: Repository<Product>,
    private readonly files: FilesService,
  ) {}

  async findMany(query: ProductsQueryDto, publicOnly: boolean) {
    const { page, limit, search, category, featured, sort = 'newest', status, ids } = query;
    const qb = this.products
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category');

    if (publicOnly) qb.andWhere('product.isPublished = true');
    else if (status) qb.andWhere('product.isPublished = :pub', { pub: status === 'published' });

    if (search?.trim()) {
      const term = `%${search.trim()}%`;
      qb.andWhere(
        new Brackets((w) =>
          w
            .where('product.name ILIKE :term', { term })
            .orWhere('product.shortDescription ILIKE :term', { term }),
        ),
      );
    }
    if (category) qb.andWhere('category.slug = :category', { category });
    if (featured !== undefined) qb.andWhere('product.isFeatured = :featured', { featured });
    if (ids) {
      const list = ids.split(',').map((id) => id.trim()).filter(Boolean).slice(0, 100);
      qb.andWhere('product.id IN (:...list)', { list: list.length ? list : ['00000000-0000-0000-0000-000000000000'] });
    }

    switch (sort) {
      case 'oldest':
        qb.orderBy('product.createdAt', 'ASC');
        break;
      case 'price-asc':
        qb.orderBy('product.price', 'ASC');
        break;
      case 'price-desc':
        qb.orderBy('product.price', 'DESC');
        break;
      case 'name':
        qb.orderBy('product.name', 'ASC');
        break;
      case 'featured':
        qb.orderBy('product.isFeatured', 'DESC')
          .addOrderBy('product.sortOrder', 'ASC')
          .addOrderBy('product.createdAt', 'DESC');
        break;
      default:
        qb.orderBy('product.sortOrder', 'ASC').addOrderBy('product.createdAt', 'DESC');
    }

    const [items, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    return paginate(items, total, page, limit);
  }

  async findPublicBySlug(slug: string) {
    const product = await this.products
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category')
      .leftJoinAndSelect('product.videos', 'video', 'video.isPublished = true')
      .where('product.slug = :slug', { slug })
      .andWhere('product.isPublished = true')
      .orderBy('video.sortOrder', 'ASC')
      .getOne();
    if (!product) throw new NotFoundException('المنتج غير موجود');
    return product;
  }

  async findOne(id: string) {
    const product = await this.products.findOne({
      where: { id },
      relations: { category: true, videos: true },
    });
    if (!product) throw new NotFoundException('المنتج غير موجود');
    return product;
  }

  async create(dto: CreateProductDto) {
    const slug = await this.uniqueSlug(dto.slug || dto.name);
    const saved = await this.products.save(this.products.create({ ...dto, slug }));
    return this.findOne(saved.id);
  }

  async update(id: string, dto: UpdateProductDto) {
    const product = await this.findOne(id);
    const removedImages = dto.images
      ? product.images.filter((url) => !dto.images!.includes(url))
      : [];

    const { slug, ...rest } = dto;
    const changes: Partial<Product> = { ...rest };
    if (slug) changes.slug = await this.uniqueSlug(slug, id);

    if (Object.keys(changes).length) await this.products.update(id, changes);
    await this.files.removeMany(removedImages);
    return this.findOne(id);
  }

  async remove(id: string) {
    const product = await this.findOne(id);
    await this.products.delete(id);
    await this.files.removeMany(product.images);
    return { success: true };
  }

  private async uniqueSlug(source: string, excludeId?: string) {
    const base = toSlug(source);
    if (!base) throw new ConflictException('تعذّر إنشاء رابط من الاسم');
    let slug = base;
    for (let i = 2; ; i++) {
      const exists = await this.products.exists({
        where: excludeId ? { slug, id: Not(excludeId) } : { slug },
      });
      if (!exists) return slug;
      slug = `${base}-${i}`;
    }
  }
}
