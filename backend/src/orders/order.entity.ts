import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { numericTransformer } from '../common/utils.js';

export type PaymentStatus = 'pending' | 'paid' | 'partial' | 'expired' | 'cancelled';
export type FulfillmentStatus = 'new' | 'processing' | 'shipped' | 'delivered' | 'cancelled';

export const PAYMENT_STATUSES: PaymentStatus[] = ['pending', 'paid', 'partial', 'expired', 'cancelled'];
export const FULFILLMENT_STATUSES: FulfillmentStatus[] = ['new', 'processing', 'shipped', 'delivered', 'cancelled'];

export interface OrderItem {
  productId: string;
  name: string;
  size: string | null;
  image: string | null;
  /** Unit price in the store's main currency at the time of ordering. */
  price: number;
  quantity: number;
}

export interface OrderCustomer {
  name: string;
  phone: string;
  city: string;
  address: string;
  notes?: string;
}

/** An order paid online (ShamCash). WhatsApp/Telegram orders are not stored. */
@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** Short public reference, also the ShamCash payment note, e.g. VRD-482913. */
  @Index({ unique: true })
  @Column({ length: 20 })
  code: string;

  @Column({ type: 'jsonb' })
  items: OrderItem[];

  @Column({ type: 'jsonb' })
  customer: OrderCustomer;

  /** Total in the store's main currency (prices as listed). */
  @Column({ type: 'numeric', precision: 12, scale: 2, transformer: numericTransformer })
  subtotal: number;

  @Column({ length: 10 })
  subtotalCurrency: string;

  /** Exchange rate used to convert the subtotal into the charged currency. */
  @Column({ type: 'numeric', precision: 14, scale: 4, transformer: numericTransformer })
  exchangeRate: number;

  /** Amount the customer must transfer, in `currency`. */
  @Column({ type: 'numeric', precision: 14, scale: 2, transformer: numericTransformer })
  amount: number;

  @Column({ length: 3, default: 'SYP' })
  currency: string;

  @Column({ type: 'numeric', precision: 14, scale: 2, default: 0, transformer: numericTransformer })
  amountPaid: number;

  @Column({ length: 20, default: 'shamcash' })
  paymentMethod: string;

  @Index()
  @Column({ type: 'varchar', length: 20, default: 'pending' })
  paymentStatus: PaymentStatus;

  @Index()
  @Column({ type: 'varchar', length: 20, default: 'new' })
  fulfillmentStatus: FulfillmentStatus;

  /** ShamCash invoice */
  @Index()
  @Column({ type: 'varchar', length: 80, nullable: true })
  invoiceId: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  receiverAddress: string | null;

  @Column({ type: 'varchar', length: 160, nullable: true })
  receiverName: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  expiresAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  paidAt: Date | null;

  @Column({ type: 'varchar', length: 40, nullable: true })
  transactionId: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  paymentResult: string | null;

  /** ShamCash flagged the payment for manual review. */
  @Column({ default: false })
  requiresReview: boolean;

  /** Last result of a "forgot the note" transaction check. */
  @Column({ type: 'varchar', length: 20, nullable: true })
  verificationStatus: string | null;

  /** Stock was taken off when the order was paid (done once). */
  @Column({ default: false })
  stockDeducted: boolean;

  /** True when created in ShamCash test mode (simulated payment). */
  @Column({ default: false })
  isTest: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  lastCheckedAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
