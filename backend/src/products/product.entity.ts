import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { Category } from '../categories/category.entity.js';
import { Video } from '../videos/video.entity.js';
import { numericTransformer } from '../common/utils.js';

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 160 })
  name: string;

  @Column({ length: 180, unique: true })
  slug: string;

  /** One-line teaser shown on cards and in the video showcase. */
  @Column({ type: 'varchar', length: 300, nullable: true })
  shortDescription: string | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'numeric', precision: 12, scale: 2, transformer: numericTransformer })
  price: number;

  /** Original price before discount (shown struck through). */
  @Column({
    type: 'numeric',
    precision: 12,
    scale: 2,
    nullable: true,
    transformer: numericTransformer,
  })
  compareAtPrice: number | null;

  /** Size / weight / volume label, e.g. "150 غ" or "100 مل". */
  @Column({ type: 'varchar', length: 60, nullable: true })
  size: string | null;

  @Column({ type: 'int', default: 0 })
  stock: number;

  /** Image URLs; the first one is the cover. */
  @Column('text', { array: true, default: '{}' })
  images: string[];

  @Index()
  @Column({ default: true })
  isPublished: boolean;

  @Column({ default: false })
  isFeatured: boolean;

  @Column({ type: 'int', default: 0 })
  sortOrder: number;

  @Column({ type: 'uuid', nullable: true })
  categoryId: string | null;

  @ManyToOne(() => Category, (category) => category.products, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'categoryId' })
  category: Relation<Category> | null;

  @OneToMany(() => Video, (video) => video.product)
  videos: Relation<Video>[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
