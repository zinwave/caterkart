import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_FULL_ADMIN_KEY, IS_STAFF_KEY, AuthUser, isFullAdmin } from './decorators';

/**
 * Authorization guard. Runs after JwtAuthGuard.
 *
 * Two levels, because "staff" is not one role:
 *   @Staff()      — admin OR vendor-admin (`isAdmin: true`)
 *   @FullAdmin()  — admin only; a vendor-admin is refused
 *
 * Routes marked with neither are open to any authenticated (or public) caller.
 * The second level exists because a vendor-admin is a supplier, not an
 * operator: they hold a staff token so they can manage their own menu, which
 * must not also let them edit the staff list, the vendor directory or payouts.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const where = [context.getHandler(), context.getClass()];
    const fullAdminOnly = this.reflector.getAllAndOverride<boolean>(IS_FULL_ADMIN_KEY, where);
    const staffOnly = this.reflector.getAllAndOverride<boolean>(IS_STAFF_KEY, where);
    if (!fullAdminOnly && !staffOnly) return true;

    const req = context.switchToHttp().getRequest();
    const user: AuthUser | undefined = req.user;
    if (!user?.isAdmin) {
      throw new ForbiddenException('Staff access required');
    }
    if (fullAdminOnly && !isFullAdmin(user)) {
      throw new ForbiddenException('Admin access required');
    }
    return true;
  }
}
