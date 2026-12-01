import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { StoreSettings } from './settings.entity.js';
import { UpdateSettingsDto } from './settings.dto.js';

const SETTINGS_ID = 1;

@Injectable()
export class SettingsService implements OnApplicationBootstrap {
  constructor(
    @InjectRepository(StoreSettings) private readonly settings: Repository<StoreSettings>,
  ) {}

  async onApplicationBootstrap() {
    if (!(await this.settings.existsBy({ id: SETTINGS_ID }))) {
      await this.settings.save(
        this.settings.create({
          id: SETTINGS_ID,
          tagline: 'فخامة تُروى بالأسود والذهب',
          announcement: 'توصيل لجميع المحافظات • اطلب الآن عبر واتساب أو تيليغرام',
          secondaryCurrencySymbol: 'ل.س',
        }),
      );
    }
  }

  async get() {
    return this.settings.findOneByOrFail({ id: SETTINGS_ID });
  }

  async update(dto: UpdateSettingsDto) {
    if (Object.keys(dto).length) await this.settings.update(SETTINGS_ID, dto);
    return this.get();
  }
}
