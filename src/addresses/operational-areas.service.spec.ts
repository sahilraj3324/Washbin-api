import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import { OperationalAreasService } from './operational-areas.service';

describe('OperationalAreasService serviceability', () => {
  const serviceId = new Types.ObjectId().toString();
  let serviceRecord: { isActive: boolean } | null;
  let matches: { _id: Types.ObjectId }[];
  let capturedPipeline: unknown[] | undefined;
  let service: OperationalAreasService;

  beforeEach(() => {
    serviceRecord = { isActive: true };
    matches = [{ _id: new Types.ObjectId() }];
    capturedPipeline = undefined;

    const serviceModel = {
      findById: jest.fn(() => ({
        select: jest.fn(() => ({
          exec: jest.fn(() => Promise.resolve(serviceRecord)),
        })),
      })),
    };

    const operationalAreaModel = {
      aggregate: jest.fn((pipeline: unknown[]) => {
        capturedPipeline = pipeline;
        return { exec: jest.fn(() => Promise.resolve(matches)) };
      }),
    };

    service = new OperationalAreasService(
      operationalAreaModel as never,
      serviceModel as never,
    );
  });

  it('matches active areas using GeoJSON longitude/latitude order', async () => {
    await expect(
      service.checkServiceability({
        serviceId,
        latitude: 28.6139,
        longitude: 77.209,
      }),
    ).resolves.toEqual({ serviceable: true });

    const geoNear = capturedPipeline?.[0] as {
      $geoNear: {
        near: { type: string; coordinates: number[] };
        query: {
          isActive: boolean;
          $or: Array<Record<string, unknown>>;
        };
      };
    };

    expect(geoNear.$geoNear.near).toEqual({
      type: 'Point',
      coordinates: [77.209, 28.6139],
    });
    expect(geoNear.$geoNear.query.isActive).toBe(true);
    expect(geoNear.$geoNear.query.$or).toEqual([
      { serviceIds: { $size: 0 } },
      { serviceIds: new Types.ObjectId(serviceId) },
    ]);
  });

  it('returns false when no active area covers the point', async () => {
    matches = [];

    await expect(
      service.checkServiceability({
        serviceId,
        latitude: 28.6139,
        longitude: 77.209,
      }),
    ).resolves.toEqual({ serviceable: false });
  });

  it('returns false before the geo query when the service is inactive', async () => {
    serviceRecord = { isActive: false };

    await expect(
      service.checkServiceability({
        serviceId,
        latitude: 28.6139,
        longitude: 77.209,
      }),
    ).resolves.toEqual({ serviceable: false });

    expect(capturedPipeline).toBeUndefined();
  });

  it('rejects a service id that does not exist', async () => {
    serviceRecord = null;

    await expect(
      service.checkServiceability({
        serviceId,
        latitude: 28.6139,
        longitude: 77.209,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
