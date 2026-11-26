import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';

// Marks a route as public — the global JwtAuthGuard lets it through with no token.
export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

// Marks a route as staff-only — the RolesGuard requires an authenticated user
// whose token carries `isAdmin: true` (covers both 'admin' and 'vendor' roles).
export const IS_STAFF_KEY = 'isStaff';
export const Staff = () => SetMetadata(IS_STAFF_KEY, true);

/**
 * Marks a route as FULL-admin-only: RolesGuard additionally requires
 * `type === 'admin'`, so a vendor-admin is refused.
 *
 * @Staff() is not that boundary and never was. A vendor-admin carries
 * `isAdmin: true` — it means "staff", not "trusted with everything" — so every
 * route that manages other people's data (the staff list, the vendor
 * directory, serviceable pincodes, payouts) needs this instead. The client has
 * a FullAdminOnly layout route that hides those pages, but a redirect is not an
 * authorization check: before this existed, a vendor could POST their own
 * number to /ck/admins and be upserted to type 'admin' on the spot.
 */
export const IS_FULL_ADMIN_KEY = 'isFullAdmin';
export const FullAdmin = () => SetMetadata(IS_FULL_ADMIN_KEY, true);

export interface AuthUser {
  phone: string;
  isAdmin: boolean;
  type?: 'admin' | 'vendor';
  vendorName?: string;
  name?: string;
}

/** A full admin — staff, and not scoped down to one vendor's own data. */
export const isFullAdmin = (user?: AuthUser | null): boolean =>
  Boolean(user?.isAdmin) && user?.type !== 'vendor';

/** A vendor-admin: staff, but may only ever see and touch their own rows. */
export const isVendorStaff = (user?: AuthUser | null): boolean =>
  Boolean(user?.isAdmin) && user?.type === 'vendor';

// Inject the authenticated user (set by JwtAuthGuard) into a handler param.
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser | undefined => {
    const req = ctx.switchToHttp().getRequest();
    return req.user;
  },
);
