import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { extname, join } from 'path';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const MAX_FILE_SIZE = 5 * 1024 * 1024;

@Injectable()
export class UploadsService {
  readonly uploadsDir = join(process.cwd(), 'uploads');

  ensureUploadsDir() {
    if (!existsSync(this.uploadsDir)) {
      mkdirSync(this.uploadsDir, { recursive: true });
    }
  }

  saveImage(file: Express.Multer.File): string {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException('Only JPEG, PNG, WebP and GIF images are allowed');
    }
    if (file.size > MAX_FILE_SIZE) {
      throw new BadRequestException('Image must be 5 MB or smaller');
    }

    this.ensureUploadsDir();

    const extension = extname(file.originalname).toLowerCase() || this.extensionFromMime(file.mimetype);
    const filename = `${randomUUID()}${extension}`;
    writeFileSync(join(this.uploadsDir, filename), file.buffer);

    return `/uploads/${filename}`;
  }

  private extensionFromMime(mime: string): string {
    switch (mime) {
      case 'image/jpeg':
        return '.jpg';
      case 'image/png':
        return '.png';
      case 'image/webp':
        return '.webp';
      case 'image/gif':
        return '.gif';
      default:
        return '.img';
    }
  }
}
