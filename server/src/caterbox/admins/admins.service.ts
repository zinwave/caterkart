import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  OnApplicationBootstrap,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { normalizePhone, toObjectId } from '../common/utils';
import { maskPhone } from '../../common/redact';

const scrypt = promisify(scryptCallback) as (
  password: string | Buffer,
  salt: string | Buffer,
  keylen: number,
) => Promise<Buffer>;

const COLLECTION = 'Admins';

/**
 * Password hashing for the staff console.
 *
 * scrypt rather than bcrypt or argon2 because it is in Node's standard library:
 * the only alternative was adding a native dependency for one hash, and this is
 * a dozen admin accounts, not a consumer login wall.
 */
const SCRYPT_KEYLEN = 64;
const MIN_PASSWORD_LENGTH = 10;

/** Format: scrypt$<salt hex>$<hash hex> — self-describing, so the scheme can change. */
const HASH_SCHEME = 'scrypt';

// Bootstrap admin(s) — always treated as full admin and cannot be removed.
const CORE_ADMINS = ['8971780778'];

export type AdminType = 'admin' | 'vendor';

export interface AdminProfile {
  isAdmin: boolean;
  type?: AdminType;
  vendorName?: string;
  name?: string;
  phone?: string;
}

@Injectable()
export class AdminsService implements OnApplicationBootstrap {
  private readonly logger = new Logger(AdminsService.name);

  constructor(@InjectConnection() private readonly connection: Connection) {}

  private get coll() {
    return this.connection.collection(COLLECTION);
  }

  // Seed the bootstrap admin(s) once at boot rather than on every list() call.
  async onApplicationBootstrap(): Promise<void> {
    try {
      await this.connection.asPromise();
      await this.ensureCore();
    } catch (err) {
      this.logger.error('Failed to ensure core admin', err);
    }
  }

  private async ensureCore(): Promise<void> {
    for (const phone of CORE_ADMINS) {
      await this.coll.updateOne(
        { phone },
        {
          $set: { type: 'admin' },
          $setOnInsert: { phone, name: 'Core Admin', core: true, active: true, createdAt: new Date() },
        },
        { upsert: true },
      );
    }
    await this.ensureBootstrapPassword();
  }

  /**
   * Seed the first admin password from the environment.
   *
   * The console is password-gated, so without this there is no way in on a fresh
   * database — and no way to set a password either, since setting one requires
   * being signed in. Only ever fills an EMPTY passwordHash: a password changed
   * through the API must not be reverted by the next restart.
   */
  private async ensureBootstrapPassword(): Promise<void> {
    const seed = process.env.ADMIN_BOOTSTRAP_PASSWORD?.trim();
    const phone = CORE_ADMINS[0];

    if (seed) {
      const doc = await this.coll.findOne({ phone });
      if (doc && !doc.passwordHash) {
        // Deliberately NOT routed through setPassword: the bootstrap seed is an
        // escape hatch for a database with no way in, and a length rule that
        // locked you out of your own console would defeat the purpose. The
        // asymmetry is real, so it is logged rather than left to surprise
        // whoever later finds the same password rejected by the admin UI.
        if (seed.length < MIN_PASSWORD_LENGTH) {
          this.logger.warn(
            `ADMIN_BOOTSTRAP_PASSWORD is ${seed.length} characters, below the ` +
              `${MIN_PASSWORD_LENGTH}-character policy enforced on every other password. ` +
              'Accepted as a bootstrap seed; change it from the admin console and ' +
              'remove it from the environment.',
          );
        }
        await this.coll.updateOne(
          { phone },
          { $set: { passwordHash: await this.hashPassword(seed) } },
        );
        this.logger.log(`seeded the core admin password for ${maskPhone(phone)}`);
      }
      return;
    }

    if (!(await this.hasPassword(phone))) {
      this.logger.warn(
        `No password is set for the core admin (${maskPhone(phone)}) and ` +
          'ADMIN_BOOTSTRAP_PASSWORD is unset — nobody can sign in to the admin console. ' +
          'Set ADMIN_BOOTSTRAP_PASSWORD and restart.',
      );
    }
  }

  async isAdmin(phone: string): Promise<boolean> {
    return (await this.profile(phone)).isAdmin;
  }

  // role + scope for a phone number (used by the app after OTP verification)
  async profile(phone: string): Promise<AdminProfile> {
    const p = normalizePhone(phone);
    if (!p) return { isAdmin: false };
    if (CORE_ADMINS.includes(p)) {
      return { isAdmin: true, type: 'admin', vendorName: '', name: 'Core Admin', phone: p };
    }
    try {
      const doc = await this.coll.findOne({ phone: p });
      if (doc && doc.active !== false) {
        return {
          isAdmin: true,
          type: (doc.type as AdminType) || 'admin',
          vendorName: doc.vendorName || '',
          name: doc.name || 'Admin',
          phone: p,
        };
      }
    } catch (err) {
      this.logger.error('profile lookup failed', err);
    }
    return { isAdmin: false };
  }

  async list(): Promise<any[]> {
    try {
      // Never project the hash out of here — this list is rendered in the UI.
      return await this.coll
        .find({}, { projection: { passwordHash: 0 } })
        .sort({ createdAt: 1 })
        .toArray();
    } catch (err) {
      this.logger.error('Failed to list admins', err);
      throw new InternalServerErrorException('Failed to list admins');
    }
  }

  async create(data: Record<string, any>): Promise<any> {
    const phone = normalizePhone(data?.phone);
    if (phone.length !== 10) throw new BadRequestException('Enter a valid 10-digit phone number');
    const name = String(data?.name || '').trim() || 'Admin';
    const vendorName = String(data?.vendorName || '').trim();
    try {
      // Belt to the @FullAdmin() braces on the route: this upserts BY PHONE,
      // so before the role check existed a vendor could post their own number
      // and be rewritten to type 'admin'. An existing row therefore keeps the
      // role it already has — creating is how you add staff, not how you
      // promote them. Changing a role is a deliberate delete-and-recreate.
      const existing = await this.coll.findOne({ phone });
      const type: AdminType = existing?.type
        ? (existing.type as AdminType)
        : data?.type === 'vendor'
          ? 'vendor'
          : 'admin';
      if (existing?.type && data?.type && data.type !== existing.type) {
        this.logger.warn(
          `refused to change ${maskPhone(phone)} from ${existing.type} to ${data.type} via create()`,
        );
      }

      await this.coll.updateOne(
        { phone },
        { $set: { phone, name, type, vendorName, active: true }, $setOnInsert: { createdAt: new Date() } },
        { upsert: true },
      );
      return await this.coll.findOne({ phone }, { projection: { passwordHash: 0 } });
    } catch (err) {
      this.logger.error('Failed to create admin', err);
      throw new InternalServerErrorException('Failed to create admin');
    }
  }

  // link/sync a vendor as a restricted "vendor" admin (called when a vendor is saved).
  // If the phone is already a FULL admin, keep them admin — don't downgrade.
  async upsertVendorAdmin(phone: string, vendorName: string): Promise<void> {
    const p = normalizePhone(phone);
    if (p.length !== 10) return;
    try {
      const existing = await this.coll.findOne({ phone: p });
      const isFullAdmin =
        CORE_ADMINS.includes(p) || (existing && (existing.core || existing.type === 'admin'));
      if (isFullAdmin) {
        // keep their admin role; just record the linked vendor name
        await this.coll.updateOne({ phone: p }, { $set: { vendorName: vendorName || existing?.vendorName || '' } });
        return;
      }
      await this.coll.updateOne(
        { phone: p },
        {
          $set: { phone: p, name: vendorName || 'Vendor', type: 'vendor', vendorName: vendorName || '', active: true },
          $setOnInsert: { createdAt: new Date() },
        },
        { upsert: true },
      );
    } catch (err) {
      this.logger.error('Failed to upsert vendor admin', err);
    }
  }

  async removeByPhone(phone: string): Promise<void> {
    const p = normalizePhone(phone);
    if (!p || CORE_ADMINS.includes(p)) return;
    try {
      await this.coll.deleteOne({ phone: p, type: 'vendor' } as any);
    } catch (err) {
      this.logger.error('Failed to remove vendor admin', err);
    }
  }

  /* ── Password authentication ──────────────────────────────────────────────
   *
   * Staff sign in with a phone number and a password, not an OTP. Two reasons
   * it is not simply the customer OTP flow with a role check: while OTP_BYPASS
   * is on, anyone could claim an admin's number and be handed a staff token, and
   * even once MSG91 is live an SMS code is a weaker gate for a console that can
   * read every customer's order than a password the holder chose.
   */

  /** Set or replace a staff member's password. */
  async setPassword(phone: string, password: string): Promise<void> {
    const p = normalizePhone(phone);
    if (p.length !== 10) throw new BadRequestException('Enter a valid 10-digit phone number');
    if (String(password).length < MIN_PASSWORD_LENGTH) {
      throw new BadRequestException(
        `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
      );
    }
    const result = await this.coll.updateOne(
      { phone: p },
      { $set: { passwordHash: await this.hashPassword(password) } },
    );
    if (!result.matchedCount) {
      throw new BadRequestException('That number is not a registered admin or vendor');
    }
    this.logger.log(`password set for ${maskPhone(p)}`);
  }

  /** Whether a staff member can sign in yet — used to warn about locked-out consoles. */
  async hasPassword(phone: string): Promise<boolean> {
    const p = normalizePhone(phone);
    const doc = p.length === 10 ? await this.coll.findOne({ phone: p }) : null;
    return Boolean(doc?.passwordHash);
  }

  /**
   * Verify a phone + password pair and return the profile behind it.
   *
   * Every failure — unknown number, no password set, wrong password, deactivated
   * account — raises the same 401 with the same message. Distinguishing them
   * would turn this endpoint into a way to enumerate which numbers are staff.
   */
  async login(phone: string, password: string): Promise<AdminProfile> {
    const p = normalizePhone(phone);
    const doc = p.length === 10 ? await this.coll.findOne({ phone: p }) : null;

    // Hash even when there is nothing to compare against, so response time does
    // not reveal whether the number is registered.
    const matched = await this.passwordMatches(
      password,
      doc?.passwordHash || (await this.decoyHash()),
    );

    if (!doc || !doc.passwordHash || !matched || doc.active === false) {
      this.logger.warn(`staff login rejected for ${maskPhone(p)}`);
      throw new UnauthorizedException('Incorrect phone number or password');
    }

    const profile = await this.profile(p);
    if (!profile.isAdmin) throw new UnauthorizedException('Incorrect phone number or password');
    return profile;
  }

  private async hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16);
    const hash = await scrypt(password, salt, SCRYPT_KEYLEN);
    return `${HASH_SCHEME}$${salt.toString('hex')}$${hash.toString('hex')}`;
  }

  private async passwordMatches(password: string, stored: string): Promise<boolean> {
    const [scheme, saltHex, hashHex] = String(stored).split('$');
    if (scheme !== HASH_SCHEME || !saltHex || !hashHex) return false;
    let expected: Buffer;
    try {
      expected = Buffer.from(hashHex, 'hex');
    } catch {
      return false;
    }
    const actual = await scrypt(password, Buffer.from(saltHex, 'hex'), expected.length);
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  }

  /** A real hash of nothing in particular, to compare against for unknown numbers. */
  private async decoyHash(): Promise<string> {
    if (!this.decoy) this.decoy = await this.hashPassword(randomBytes(32).toString('hex'));
    return this.decoy;
  }
  private decoy?: string;

  async remove(id: string): Promise<{ ok: boolean }> {
    try {
      const _id = toObjectId(id);
      const doc = await this.coll.findOne({ _id } as any);
      if (doc && (doc.core || CORE_ADMINS.includes(String(doc.phone)))) {
        throw new BadRequestException('The core admin cannot be removed');
      }
      await this.coll.deleteOne({ _id } as any);
      return { ok: true };
    } catch (err) {
      if (err instanceof BadRequestException) throw err;
      this.logger.error('Failed to delete admin', err);
      throw new InternalServerErrorException('Failed to delete admin');
    }
  }
}
