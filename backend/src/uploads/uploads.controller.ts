import {
  BadRequestException,
  Controller,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import { diskStorage } from 'multer';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { UPLOADS_ROOT } from '../common/files.service.js';

const MB = 1024 * 1024;
export const MAX_IMAGE_SIZE = 10 * MB;
export const MAX_VIDEO_SIZE = 300 * MB;

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'];
const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];

function storageFor(folder: 'images' | 'videos') {
  const destination = join(UPLOADS_ROOT, folder);
  mkdirSync(destination, { recursive: true });
  return diskStorage({
    destination,
    filename: (_req, file, cb) => {
      const ext = extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '') || '';
      cb(null, `${Date.now()}-${randomBytes(6).toString('hex')}${ext}`);
    },
  });
}

function filterFor(types: string[], message: string) {
  return (
    _req: unknown,
    file: Express.Multer.File,
    cb: (error: Error | null, accept: boolean) => void,
  ) => {
    if (types.includes(file.mimetype)) cb(null, true);
    else cb(new BadRequestException(message), false);
  };
}

const fileBody = {
  schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } },
};

@ApiTags('admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('admin/uploads')
export class UploadsController {
  @Post('image')
  @ApiConsumes('multipart/form-data')
  @ApiBody(fileBody)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: storageFor('images'),
      limits: { fileSize: MAX_IMAGE_SIZE },
      fileFilter: filterFor(IMAGE_TYPES, 'صيغة الصورة غير مدعومة (JPG, PNG, WEBP, AVIF, GIF)'),
    }),
  )
  uploadImage(@UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('لم يتم إرسال أي ملف');
    return { url: `/uploads/images/${file.filename}`, size: file.size, mimetype: file.mimetype };
  }

  @Post('video')
  @ApiConsumes('multipart/form-data')
  @ApiBody(fileBody)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: storageFor('videos'),
      limits: { fileSize: MAX_VIDEO_SIZE },
      fileFilter: filterFor(VIDEO_TYPES, 'صيغة الفيديو غير مدعومة (MP4, WEBM, MOV)'),
    }),
  )
  uploadVideo(@UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('لم يتم إرسال أي ملف');
    return { url: `/uploads/videos/${file.filename}`, size: file.size, mimetype: file.mimetype };
  }
}
