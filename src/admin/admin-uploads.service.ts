import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getStorage } from 'firebase-admin/storage';
import { FirebaseService } from '../firebase/firebase.service';

export interface AdminImageUpload {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
}

export interface UploadedImageResult {
  url: string;
  path: string;
}

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

@Injectable()
export class AdminUploadsService {
  private readonly logger = new Logger(AdminUploadsService.name);

  constructor(private readonly firebase: FirebaseService) {}

  async uploadImage(file?: AdminImageUpload): Promise<UploadedImageResult> {
    if (!file) {
      throw new BadRequestException('Please select an image to upload');
    }

    const extension = EXTENSIONS[file.mimetype];
    if (!extension) {
      throw new BadRequestException(
        'Only JPG, PNG, WebP, and GIF images are allowed',
      );
    }

    if (file.size > MAX_IMAGE_SIZE) {
      throw new BadRequestException('Image must be 5 MB or smaller');
    }

    const path = `admin/services/${randomUUID()}.${extension}`;
    const downloadToken = randomUUID();

    try {
      const bucket = getStorage(this.firebase.getAdminApp()).bucket();
      const storageFile = bucket.file(path);

      await storageFile.save(file.buffer, {
        resumable: false,
        metadata: {
          contentType: file.mimetype,
          cacheControl: 'public, max-age=31536000, immutable',
          metadata: {
            firebaseStorageDownloadTokens: downloadToken,
          },
        },
      });

      return {
        path,
        url:
          `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(bucket.name)}` +
          `/o/${encodeURIComponent(path)}?alt=media&token=${downloadToken}`,
      };
    } catch (error) {
      this.logger.error(
        `Firebase Storage upload failed for ${file.originalname}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Image upload failed. Check the Firebase Storage configuration.',
      );
    }
  }
}
