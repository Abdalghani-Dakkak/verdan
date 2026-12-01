import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FilesService } from '../common/files.service.js';
import { paginate } from '../common/utils.js';
import { Video } from './video.entity.js';
import { CreateVideoDto, UpdateVideoDto, VideosQueryDto } from './videos.dto.js';

@Injectable()
export class VideosService {
  constructor(
    @InjectRepository(Video) private readonly videos: Repository<Video>,
    private readonly files: FilesService,
  ) {}

  async findMany(query: VideosQueryDto, publicOnly: boolean) {
    const { page, limit, search, productId, showcase, published } = query;
    const qb = this.videos
      .createQueryBuilder('video')
      .leftJoinAndSelect('video.product', 'product')
      .orderBy('video.sortOrder', 'ASC')
      .addOrderBy('video.createdAt', 'DESC');

    if (publicOnly) {
      qb.andWhere('video.isPublished = true');
      // Hide links to unpublished products on the storefront.
      qb.andWhere('(product.id IS NULL OR product.isPublished = true)');
    } else if (published !== undefined) {
      qb.andWhere('video.isPublished = :published', { published });
    }
    if (search?.trim()) qb.andWhere('video.title ILIKE :term', { term: `%${search.trim()}%` });
    if (productId) qb.andWhere('video.productId = :productId', { productId });
    if (showcase !== undefined) qb.andWhere('video.isShowcase = :showcase', { showcase });

    const [items, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    return paginate(items, total, page, limit);
  }

  async findOne(id: string) {
    const video = await this.videos.findOne({ where: { id }, relations: { product: true } });
    if (!video) throw new NotFoundException('الفيديو غير موجود');
    return video;
  }

  async create(dto: CreateVideoDto) {
    const saved = await this.videos.save(this.videos.create(dto));
    return this.findOne(saved.id);
  }

  async update(id: string, dto: UpdateVideoDto) {
    const video = await this.findOne(id);
    const oldFiles: (string | null)[] = [];
    if (dto.videoUrl !== undefined && dto.videoUrl !== video.videoUrl) oldFiles.push(video.videoUrl);
    if (dto.posterUrl !== undefined && dto.posterUrl !== video.posterUrl) oldFiles.push(video.posterUrl);

    if (Object.keys(dto).length) await this.videos.update(id, dto);
    await this.files.removeMany(oldFiles);
    return this.findOne(id);
  }

  async remove(id: string) {
    const video = await this.findOne(id);
    await this.videos.delete(id);
    await this.files.removeMany([video.videoUrl, video.posterUrl]);
    return { success: true };
  }
}
