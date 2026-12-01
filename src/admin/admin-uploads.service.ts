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

const MAX_IMAGE_SIZE = 4 * 1024 * 1024;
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

    if (!hasValidImageSignature(file.mimetype, file.buffer)) {
      throw new BadRequestException('The selected file is not a valid image');
    }

    if (file.size > MAX_IMAGE_SIZE) {
      throw new BadRequestException('Image must be 4 MB or smaller');
    }

    const path = `admin/images/${randomUUID()}.${extension}`;
    const downloadToken = randomUUID();

    const storage = getStorage(this.firebase.getAdminApp());
    const bucketNames = this.firebase.getStorageBucketNames();
    let lastError: unknown;

    for (const [index, bucketName] of bucketNames.entries()) {
      try {
        const bucket = storage.bucket(bucketName);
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
        lastError = error;
        const hasFallback = index < bucketNames.length - 1;
        if (!hasFallback || !isNotFoundError(error)) break;
      }
    }

    this.logger.error(
      `Firebase Storage upload failed for ${file.originalname}`,
      lastError instanceof Error ? lastError.stack : String(lastError),
    );
    throw new InternalServerErrorException(
      'Image upload failed. Check the Firebase Storage configuration.',
    );
  }
}

function isNotFoundError(error: unknown): boolean {
  if (!error || typeof error !== 'object' || !('code' in error)) return false;
  const code = (error as { code?: unknown }).code;
  return code === 404 || code === '404';
}

function hasValidImageSignature(mimetype: string, buffer: Buffer): boolean {
  if (mimetype === 'image/jpeg') {
    return (
      buffer.length >= 3 &&
      buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))
    );
  }
  if (mimetype === 'image/png') {
    return (
      buffer.length >= 8 &&
      buffer
        .subarray(0, 8)
        .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    );
  }
  if (mimetype === 'image/gif') {
    const signature = buffer.toString('ascii', 0, 6);
    return signature === 'GIF87a' || signature === 'GIF89a';
  }
  if (mimetype === 'image/webp') {
    return (
      buffer.length >= 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP'
    );
  }
  return false;
}
