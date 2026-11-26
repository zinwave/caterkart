import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';
import { IS_FULL_ADMIN_KEY, IS_STAFF_KEY, type AuthUser } from './decorators';

/**
 * The boundary this guard draws is the one the whole ops console rests on.
 * Before @FullAdmin() existed every staff route accepted a vendor token, and
 * the only thing standing between a supplier and the staff list was a
 * client-side <Navigate>. These cases pin that shut.
 */

const ADMIN: AuthUser = { phone: '9000000001', isAdmin: true, type: 'admin' };
const VENDOR: AuthUser = { phone: '9000000002', isAdmin: true, type: 'vendor', vendorName: 'Anna' };
const CUSTOMER: AuthUser = { phone: '9000000003', isAdmin: false };

/** A Reflector that reports whichever metadata keys the route carries. */
function guardFor(keys: string[]) {
  const reflector = {
    getAllAndOverride: (key: string) => keys.includes(key) || undefined,
  } as unknown as Reflector;
  return new RolesGuard(reflector);
}

const ctxFor = (user?: AuthUser) =>
  ({
    getHandler: () => () => undefined,
    getClass: () => class {},
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  }) as any;

describe('RolesGuard', () => {
  it('lets anyone through a route with no role metadata', () => {
    expect(guardFor([]).canActivate(ctxFor(undefined))).toBe(true);
  });

  describe('@Staff()', () => {
    const guard = guardFor([IS_STAFF_KEY]);

    it.each([
      ['an admin', ADMIN],
      ['a vendor', VENDOR],
    ])('admits %s', (_label, user) => {
      expect(guard.canActivate(ctxFor(user))).toBe(true);
    });

    it('refuses a customer', () => {
      expect(() => guard.canActivate(ctxFor(CUSTOMER))).toThrow(ForbiddenException);
    });

    it('refuses an unauthenticated caller', () => {
      expect(() => guard.canActivate(ctxFor(undefined))).toThrow(ForbiddenException);
    });
  });

  describe('@FullAdmin()', () => {
    const guard = guardFor([IS_FULL_ADMIN_KEY, IS_STAFF_KEY]);

    it('admits an admin', () => {
      expect(guard.canActivate(ctxFor(ADMIN))).toBe(true);
    });

    it('REFUSES a vendor, even though they carry isAdmin', () => {
      // The whole point: isAdmin means "staff", not "trusted with everything".
      expect(() => guard.canActivate(ctxFor(VENDOR))).toThrow(/Admin access required/);
    });

    it('refuses a customer', () => {
      expect(() => guard.canActivate(ctxFor(CUSTOMER))).toThrow(ForbiddenException);
    });

    it('holds when the route is marked full-admin without @Staff()', () => {
      const bare = guardFor([IS_FULL_ADMIN_KEY]);
      expect(bare.canActivate(ctxFor(ADMIN))).toBe(true);
      expect(() => bare.canActivate(ctxFor(VENDOR))).toThrow(/Admin access required/);
    });
  });
});
