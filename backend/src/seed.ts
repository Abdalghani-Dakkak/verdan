/**
 * Fills the database with demo categories and products.
 * Usage: npm run seed            (skips if products already exist)
 *        npm run seed -- --force (adds demo data anyway)
 */
import { NestFactory } from '@nestjs/core';
import { getRepositoryToken } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { AppModule } from './app.module.js';
import { Category } from './categories/category.entity.js';
import { toSlug } from './common/utils.js';
import { Product } from './products/product.entity.js';

const categories = [
  { name: 'أعشاب ومساحيق طبيعية', description: 'سدر ونواة تمر وورد وشبّة، مطحونة ومنقّاة بلا إضافات.' },
  { name: 'عناية بالشعر', description: 'حناء وخلطات أعشاب لتقوية الشعر وتلوينه طبيعياً.' },
];

const products: Array<Omit<Partial<Product>, 'category'> & { category: string }> = [
  { name: 'سدر المدينة', category: 'أعشاب ومساحيق طبيعية', price: 8, size: '250 غ', stock: 40, isFeatured: true, shortDescription: 'ورق سدر من المدينة المنورة، مطحون ناعماً لغسل الشعر والجسم.' },
  { name: 'نواة التمر', category: 'أعشاب ومساحيق طبيعية', price: 7, size: '250 غ', stock: 30, isFeatured: true, shortDescription: 'نوى تمر محمّص ومطحون، يُشرب كالقهوة بلا كافيين.' },
  { name: 'حناء طبيعية', category: 'عناية بالشعر', price: 6, size: '200 غ', stock: 50, isFeatured: true, shortDescription: 'حناء خضراء ناعمة لصبغ الشعر وتقويته بلون نحاسي.' },
  { name: 'ورد جوري مجفف', category: 'أعشاب ومساحيق طبيعية', price: 9, size: '100 غ', stock: 25, isFeatured: true, shortDescription: 'براعم ورد جوري مجففة للشاي والحمام والتعطير.' },
  { name: 'شبّة طبيعية', category: 'أعشاب ومساحيق طبيعية', price: 4, size: '150 غ', stock: 60, shortDescription: 'حجر شبّة شفاف، مزيل عرق طبيعي ومطهّر بعد الحلاقة.' },
  { name: 'خلطة أعشاب للشعر', category: 'عناية بالشعر', price: 12, compareAtPrice: 15, size: '300 غ', stock: 15, shortDescription: 'سدر وحناء وإكليل الجبل وحلبة في خلطة واحدة لتقوية الشعر.' },
];

const description =
  'منتج طبيعي 100%، يُجفّف في الظل ويُطحن ويُعبّأ بلا مواد حافظة أو عطور مضافة.\n\n' +
  '• مكوّن واحد بلا إضافات\n• معبّأ في كيس محكم يحفظ الرائحة\n• توصيل إلى جميع المحافظات';

async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  const categoryRepo = app.get<Repository<Category>>(getRepositoryToken(Category));
  const productRepo = app.get<Repository<Product>>(getRepositoryToken(Product));

  const force = process.argv.includes('--force');
  if (!force && (await productRepo.count()) > 0) {
    console.log('Products already exist — skipping demo seed (use --force to add anyway).');
    await app.close();
    return;
  }

  const bySlug = new Map<string, Category>();
  for (const [index, c] of categories.entries()) {
    const slug = toSlug(c.name);
    const existing = await categoryRepo.findOneBy({ slug });
    bySlug.set(
      c.name,
      existing ?? (await categoryRepo.save(categoryRepo.create({ ...c, slug, sortOrder: index }))),
    );
  }

  for (const [index, { category, ...p }] of products.entries()) {
    const slug = toSlug(p.name!);
    if (await productRepo.existsBy({ slug })) continue;
    await productRepo.save(
      productRepo.create({
        ...p,
        slug,
        description,
        images: [],
        sortOrder: index,
        categoryId: bySlug.get(category)!.id,
      }),
    );
  }

  console.log(`Seeded ${categories.length} categories and ${products.length} products.`);
  await app.close();
}

await seed();
