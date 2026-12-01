import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import { numericTransformer } from '../common/utils.js';

/** Single-row table (id = 1) holding store-wide settings. */
@Entity('store_settings')
export class StoreSettings {
  @PrimaryColumn({ type: 'int', default: 1 })
  id: number;

  @Column({ length: 120, default: 'Verdan' })
  storeName: string;

  @Column({ type: 'varchar', length: 300, nullable: true })
  tagline: string | null;

  /** International format digits only, e.g. 963912345678. */
  @Column({ type: 'varchar', length: 30, nullable: true })
  whatsappNumber: string | null;

  /** Telegram username without @. */
  @Column({ type: 'varchar', length: 64, nullable: true })
  telegramUsername: string | null;

  @Column({ default: true })
  whatsappEnabled: boolean;

  @Column({ default: true })
  telegramEnabled: boolean;

  /** Opening line of the order message. */
  @Column({ type: 'varchar', length: 300, default: 'مرحباً، أود تقديم الطلب التالي:' })
  orderGreeting: string;

  @Column({ type: 'varchar', length: 300, nullable: true })
  announcement: string | null;

  @Column({ default: true })
  announcementEnabled: boolean;

  @Column({ length: 10, default: '$' })
  currencySymbol: string;

  /** Optional second currency shown next to prices (e.g. ل.س). */
  @Column({ type: 'varchar', length: 10, nullable: true })
  secondaryCurrencySymbol: string | null;

  /** How many units of the secondary currency equal 1 main unit. */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 4,
    nullable: true,
    transformer: numericTransformer,
  })
  exchangeRate: number | null;

  /** Offer "pay with ShamCash" at checkout (also needs exchangeRate and an API token). */
  @Column({ default: false })
  shamcashEnabled: boolean;

  @Column({ type: 'varchar', length: 300, nullable: true })
  instagramUrl: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  facebookUrl: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  tiktokUrl: string | null;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
