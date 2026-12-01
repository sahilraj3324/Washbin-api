import { BadRequestException } from '@nestjs/common';
import { getStorage } from 'firebase-admin/storage';
import { FirebaseService } from '../firebase/firebase.service';
import { AdminImageUpload, AdminUploadsService } from './admin-uploads.service';

jest.mock('firebase-admin/storage', () => ({
  getStorage: jest.fn(),
}));

const getStorageMock = jest.mocked(getStorage);

describe('AdminUploadsService', () => {
  const firebase = {
    getAdminApp: jest.fn(() => ({})),
    getStorageBucketNames: jest.fn(() => ['washbin.firebasestorage.app']),
  } as unknown as FirebaseService;
  const service = new AdminUploadsService(firebase);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rejects a missing file', async () => {
    await expect(service.uploadImage()).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects a file whose contents do not match its image type', async () => {
    await expect(
      service.uploadImage(image({ buffer: Buffer.from('<html>') })),
    ).rejects.toThrow('The selected file is not a valid image');
  });

  it('uploads a validated image and returns its Firebase download URL', async () => {
    const save = jest
      .fn<(buffer: Buffer, options: TestUploadOptions) => Promise<void>>()
      .mockResolvedValue(undefined);
    const file = jest.fn(() => ({ save }));
    const bucket = jest.fn(() => ({
      name: 'washbin.firebasestorage.app',
      file,
    }));
    getStorageMock.mockReturnValue({ bucket } as never);

    const result = await service.uploadImage(image());

    expect(result.path).toMatch(/^admin\/images\/[0-9a-f-]+\.png$/);
    expect(result.url).toContain(
      'https://firebasestorage.googleapis.com/v0/b/washbin.firebasestorage.app/o/admin%2Fimages%2F',
    );
    expect(save).toHaveBeenCalledTimes(1);
    const [uploadedBuffer, options] = save.mock.calls[0] as unknown as [
      Buffer,
      TestUploadOptions,
    ];
    expect(Buffer.isBuffer(uploadedBuffer)).toBe(true);
    expect(options.resumable).toBe(false);
    expect(options.metadata.contentType).toBe('image/png');
  });
});

function image(overrides: Partial<AdminImageUpload> = {}): AdminImageUpload {
  const buffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return {
    buffer,
    mimetype: 'image/png',
    originalname: 'service.png',
    size: buffer.length,
    ...overrides,
  };
}

interface TestUploadOptions {
  resumable: boolean;
  metadata: { contentType: string };
}
