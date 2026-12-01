import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { Product } from '../products/product.entity.js';

@Entity('videos')
export class Video {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 160 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  /** Uploaded file path (/uploads/videos/...) or an external .mp4 URL. */
  @Column({ type: 'text' })
  videoUrl: string;

  /** Cover image shown before the video plays. */
  @Column({ type: 'text', nullable: true })
  posterUrl: string | null;

  @Column({ type: 'uuid', nullable: true })
  productId: string | null;

  @ManyToOne(() => Product, (product) => product.videos, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'productId' })
  product: Relation<Product> | null;

  /** Shown as a full-screen cinematic section on the home page. */
  @Column({ default: false })
  isShowcase: boolean;

  @Index()
  @Column({ default: true })
  isPublished: boolean;

  @Column({ type: 'int', default: 0 })
  sortOrder: number;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
