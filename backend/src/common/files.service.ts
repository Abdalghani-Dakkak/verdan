import { Injectable, Logger } from '@nestjs/common';
import { unlink } from 'node:fs/promises';
import { join, normalize } from 'node:path';

export const UPLOADS_ROOT = join(process.cwd(), 'uploads');

@Injectable()
export class FilesService {
  private readonly logger = new Logger(FilesService.name);

  /** Deletes a file previously uploaded to /uploads. Ignores external URLs. */
  async removeIfLocal(url?: string | null): Promise<void> {
    if (!url || !url.startsWith('/uploads/')) return;
    const target = normalize(join(UPLOADS_ROOT, url.replace(/^\/uploads\//, '')));
    if (!target.startsWith(UPLOADS_ROOT)) return;
    try {
      await unlink(target);
    } catch (error) {
      this.logger.warn(`Could not delete ${url}: ${(error as Error).message}`);
    }
  }

  async removeMany(urls: (string | null | undefined)[]): Promise<void> {
    await Promise.all(urls.map((url) => this.removeIfLocal(url)));
  }
}
