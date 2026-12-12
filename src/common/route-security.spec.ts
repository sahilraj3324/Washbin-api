import { RequestMethod, Type } from '@nestjs/common';
import {
  GUARDS_METADATA,
  METHOD_METADATA,
  PATH_METADATA,
} from '@nestjs/common/constants';
import { AddressesController } from '../addresses/addresses.controller';
import { AvailabilityController } from '../availability/availability.controller';
import { CategoriesController } from '../categories/categories.controller';
import { CustomerProfileController } from '../customer-auth/customer-profile.controller';
import { PartnerAssignmentController } from '../partner-assignment/partner-assignment.controller';
import { PartnerServicesController } from '../partner-services/partner-services.controller';
import { PartnersController } from '../partners/partners.controller';
import { ServicesController } from '../services/services.controller';

interface RouteSurface {
  method: string;
  path: string;
  guarded: boolean;
}

function joinPath(controllerPath: string, methodPath: string): string {
  return `/${controllerPath}/${methodPath}`
    .replace(/\/{2,}/g, '/')
    .replace(/\/$/, '');
}

function routeSurface(controller: Type<unknown>): RouteSurface[] {
  const controllerPath = Reflect.getMetadata(
    PATH_METADATA,
    controller,
  ) as string;
  const classGuards =
    (Reflect.getMetadata(GUARDS_METADATA, controller) as
      unknown[] | undefined) ?? [];
  const prototype = controller.prototype as Record<string, unknown>;

  return Object.getOwnPropertyNames(prototype)
    .flatMap((name): RouteSurface[] => {
      if (name === 'constructor') return [];

      const candidate = prototype[name];
      if (typeof candidate !== 'function') return [];

      const handler = candidate as (...args: unknown[]) => unknown;
      const requestMethod = Reflect.getMetadata(METHOD_METADATA, handler) as
        RequestMethod | undefined;

      if (requestMethod === undefined) return [];

      const methodPath =
        (Reflect.getMetadata(PATH_METADATA, handler) as string | undefined) ??
        '';
      const methodGuards =
        (Reflect.getMetadata(GUARDS_METADATA, handler) as
          unknown[] | undefined) ?? [];

      return [
        {
          method: RequestMethod[requestMethod],
          path: joinPath(controllerPath, methodPath),
          guarded: classGuards.length > 0 || methodGuards.length > 0,
        },
      ];
    })
    .sort((a, b) =>
      `${a.path}:${a.method}`.localeCompare(`${b.path}:${b.method}`),
    );
}

describe('public API route security', () => {
  it('exposes customer profiles only through the authenticated /me route', () => {
    expect(routeSurface(CustomerProfileController)).toEqual([
      { method: 'GET', path: '/customers/me', guarded: true },
      { method: 'PATCH', path: '/customers/me', guarded: true },
    ]);
  });

  it('exposes only authenticated partner self-service routes', () => {
    expect(routeSurface(PartnersController)).toEqual([
      { method: 'GET', path: '/partners/me', guarded: true },
      { method: 'PATCH', path: '/partners/me', guarded: true },
      {
        method: 'POST',
        path: '/partners/me/submit-for-review',
        guarded: true,
      },
    ]);
  });

  it('keeps catalogue reads public without public catalogue mutations', () => {
    expect(routeSurface(ServicesController)).toEqual([
      { method: 'GET', path: '/services', guarded: false },
      { method: 'GET', path: '/services/:id', guarded: false },
    ]);
    expect(routeSurface(CategoriesController)).toEqual([
      { method: 'GET', path: '/categories', guarded: false },
      { method: 'GET', path: '/categories/:id', guarded: false },
      { method: 'GET', path: '/categories/:id/services', guarded: false },
    ]);
  });

  it('keeps only serviceability public and protects customer addresses', () => {
    expect(routeSurface(AddressesController)).toEqual([
      {
        method: 'POST',
        path: '/addresses/check-serviceability',
        guarded: false,
      },
      { method: 'GET', path: '/addresses/me', guarded: true },
      { method: 'POST', path: '/addresses/me', guarded: true },
      { method: 'DELETE', path: '/addresses/me/:id', guarded: true },
      { method: 'PATCH', path: '/addresses/me/:id', guarded: true },
    ]);
  });

  it('does not expose partner services or live location by partner id', () => {
    expect(routeSurface(PartnerServicesController)).toEqual([
      { method: 'GET', path: '/partner-services/me', guarded: true },
      { method: 'POST', path: '/partner-services/me', guarded: true },
      { method: 'PATCH', path: '/partner-services/me/:id', guarded: true },
    ]);
    expect(routeSurface(AvailabilityController)).toEqual([
      { method: 'GET', path: '/availability/me', guarded: true },
      { method: 'PATCH', path: '/availability/me', guarded: true },
      { method: 'PATCH', path: '/availability/me/location', guarded: true },
    ]);
  });

  it('protects every matching and scheduling control route', () => {
    expect(routeSurface(PartnerAssignmentController)).toEqual([
      {
        method: 'POST',
        path: '/partner-assignment/:assignmentId/accept',
        guarded: true,
      },
      {
        method: 'POST',
        path: '/partner-assignment/:assignmentId/reject',
        guarded: true,
      },
      {
        method: 'POST',
        path: '/partner-assignment/bookings/:bookingId/start',
        guarded: true,
      },
      {
        method: 'GET',
        path: '/partner-assignment/offers/me',
        guarded: true,
      },
      {
        method: 'GET',
        path: '/partner-assignment/sweep-expired',
        guarded: true,
      },
      {
        method: 'POST',
        path: '/partner-assignment/sweep-expired',
        guarded: true,
      },
    ]);
  });
});
