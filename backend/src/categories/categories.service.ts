import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { toSlug } from '../common/utils.js';
import { Product } from '../products/product.entity.js';
import { Category } from './category.entity.js';
import { CreateCategoryDto, UpdateCategoryDto } from './categories.dto.js';

@Injectable()
export class CategoriesService {
  constructor(@InjectRepository(Category) private readonly categories: Repository<Category>) {}

  /** Categories with the number of products in each (published only when `publishedOnly`). */
  async findAll(publishedOnly: boolean) {
    const { entities, raw } = await this.categories
      .createQueryBuilder('category')
      .addSelect((sub) => {
        sub.select('COUNT(*)').from(Product, 'p').where('p.categoryId = category.id');
        if (publishedOnly) sub.andWhere('p.isPublished = true');
        return sub;
      }, 'product_count')
      .orderBy('category.sortOrder', 'ASC')
      .addOrderBy('category.createdAt', 'ASC')
      .getRawAndEntities<{ product_count: string }>();
    return entities.map((category, i) => ({
      ...category,
      productCount: Number(raw[i]?.product_count ?? 0),
    }));
  }

  async findOne(id: string) {
    const category = await this.categories.findOneBy({ id });
    if (!category) throw new NotFoundException('التصنيف غير موجود');
    return category;
  }

  async create(dto: CreateCategoryDto) {
    const slug = await this.uniqueSlug(dto.slug || dto.name);
    return this.categories.save(this.categories.create({ ...dto, slug }));
  }

  async update(id: string, dto: UpdateCategoryDto) {
    const category = await this.findOne(id);
    if (dto.slug !== undefined || (dto.name && dto.name !== category.name && !dto.slug)) {
      const wanted = dto.slug || dto.name || category.name;
      category.slug = await this.uniqueSlug(wanted, id);
    }
    Object.assign(category, { ...dto, slug: category.slug });
    return this.categories.save(category);
  }

  async remove(id: string) {
    const category = await this.findOne(id);
    await this.categories.remove(category);
    return { success: true };
  }

  private async uniqueSlug(source: string, excludeId?: string) {
    const base = toSlug(source);
    if (!base) throw new ConflictException('تعذّر إنشاء رابط من الاسم');
    let slug = base;
    for (let i = 2; ; i++) {
      const exists = await this.categories.exists({
        where: excludeId ? { slug, id: Not(excludeId) } : { slug },
      });
      if (!exists) return slug;
      slug = `${base}-${i}`;
    }
  }
}
