import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { AdminsService } from './admins.service';

/**
 * Password auth is the admin console's only gate while OTP_BYPASS is on, so the
 * properties worth pinning down are the ones that would quietly weaken it: a
 * hash that is reversible, a login that reveals which numbers are staff, and a
 * bootstrap seed that overwrites a password someone has since changed.
 */

const CORE = '8971780778';

type Row = Record<string, any>;

function fakeConnection(docs: Row[] = []) {
  const rows: Row[] = docs.map((d) => ({ ...d }));
  const match = (q: any) => rows.find((r) => (q.phone ? r.phone === q.phone : false));
  return {
    asPromise: async () => undefined,
    collection: () => ({
      findOne: async (q: any, opts?: any) => {
        const row = match(q);
        if (!row) return null;
        if (opts?.projection?.passwordHash === 0) {
          const { passwordHash, ...rest } = row;
          return rest;
        }
        return row;
      },
      updateOne: async (q: any, update: any, options?: any) => {
        let row: Row | undefined = match(q);
        if (!row && options?.upsert) {
          row = { ...(update.$setOnInsert ?? {}), phone: q.phone } as Row;
          rows.push(row);
        }
        if (!row) return { matchedCount: 0 };
        Object.assign(row, update.$set ?? {});
        return { matchedCount: 1 };
      },
      find: () => ({
        sort: () => ({
          toArray: async () => rows.map(({ passwordHash: _hash, ...rest }) => rest),
        }),
      }),
      deleteOne: async () => undefined,
    }),
    rows,
  } as any;
}

function build(docs: Row[] = []) {
  const connection = fakeConnection(docs);
  return {
    service: new AdminsService(connection),
    rows: connection.rows as Row[],
    core: () => (connection.rows as Row[]).find((r) => r.phone === CORE) as Row,
  };
}

describe('AdminsService password auth', () => {
  const ORIGINAL = process.env.ADMIN_BOOTSTRAP_PASSWORD;
  afterEach(() => {
    if (ORIGINAL === undefined) delete process.env.ADMIN_BOOTSTRAP_PASSWORD;
    else process.env.ADMIN_BOOTSTRAP_PASSWORD = ORIGINAL;
  });

  it('stores a salted hash, never the password', async () => {
    const { service, rows } = build([{ phone: '9000000001', type: 'admin', active: true }]);
    await service.setPassword('9000000001', 'correct-horse-battery');

    const stored = rows[0].passwordHash as string;
    expect(stored).not.toContain('correct-horse-battery');
    expect(stored).toMatch(/^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
  });

  it('salts per account, so two identical passwords hash differently', async () => {
    const { service, rows } = build([
      { phone: '9000000001', type: 'admin', active: true },
      { phone: '9000000002', type: 'vendor', active: true },
    ]);
    await service.setPassword('9000000001', 'same-password-here');
    await service.setPassword('9000000002', 'same-password-here');

    expect(rows[0].passwordHash).not.toBe(rows[1].passwordHash);
  });

  it('accepts the right password and returns the role', async () => {
    const { service } = build([
      { phone: '9000000002', type: 'vendor', vendorName: 'Anna Kitchen', name: 'Anna', active: true },
    ]);
    await service.setPassword('9000000002', 'vendor-password-1');

    const profile = await service.login('+919000000002', 'vendor-password-1');
    expect(profile).toMatchObject({ isAdmin: true, type: 'vendor', vendorName: 'Anna Kitchen' });
  });

  it('rejects the wrong password', async () => {
    const { service } = build([{ phone: '9000000001', type: 'admin', active: true }]);
    await service.setPassword('9000000001', 'correct-horse-battery');

    await expect(service.login('9000000001', 'wrong-password-xx')).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('gives an unknown number the same answer as a wrong password', async () => {
    const { service } = build([{ phone: '9000000001', type: 'admin', active: true }]);
    await service.setPassword('9000000001', 'correct-horse-battery');

    const unknown = await service.login('9999999999', 'anything-at-all').catch((e) => e);
    const wrong = await service.login('9000000001', 'wrong-password-xx').catch((e) => e);
    // Identical message: otherwise this endpoint enumerates staff numbers.
    expect(unknown.message).toBe(wrong.message);
  });

  it('refuses an account that has no password set', async () => {
    const { service } = build([{ phone: '9000000001', type: 'admin', active: true }]);
    await expect(service.login('9000000001', '')).rejects.toThrow(UnauthorizedException);
  });

  it('refuses a deactivated account that still has a password', async () => {
    const { service, rows } = build([{ phone: '9000000002', type: 'vendor', active: true }]);
    await service.setPassword('9000000002', 'vendor-password-1');
    rows[0].active = false;

    await expect(service.login('9000000002', 'vendor-password-1')).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects a short password where passwords are set', async () => {
    const { service } = build([{ phone: '9000000001', type: 'admin', active: true }]);
    await expect(service.setPassword('9000000001', 'short')).rejects.toThrow(BadRequestException);
  });

  it('refuses to set a password for a number that is not staff', async () => {
    const { service } = build([]);
    await expect(service.setPassword('9000000009', 'long-enough-password')).rejects.toThrow(
      /not a registered admin/,
    );
  });

  it('seeds the core admin password at boot, and never clobbers a changed one', async () => {
    process.env.ADMIN_BOOTSTRAP_PASSWORD = 'bootstrap-password-1';
    const { service, core } = build([{ phone: CORE, type: 'admin', core: true, active: true }]);

    await service.onApplicationBootstrap();
    await expect(service.login(CORE, 'bootstrap-password-1')).resolves.toMatchObject({
      isAdmin: true,
    });

    // Someone changes it; a restart must not revert them to the env value.
    await service.setPassword(CORE, 'chosen-by-the-admin');
    const changed = core().passwordHash;
    await service.onApplicationBootstrap();

    expect(core().passwordHash).toBe(changed);
    await expect(service.login(CORE, 'bootstrap-password-1')).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('accepts a bootstrap seed below the policy length', async () => {
    // The escape hatch is deliberate: a length rule on the seed could lock you
    // out of the console entirely. Pinned because it is relied on in practice.
    process.env.ADMIN_BOOTSTRAP_PASSWORD = 'abcd1234';
    const { service } = build([{ phone: CORE, type: 'admin', core: true, active: true }]);

    await service.onApplicationBootstrap();
    await expect(service.login(CORE, 'abcd1234')).resolves.toMatchObject({ isAdmin: true });
    // ...but the same password cannot be set through the API.
    await expect(service.setPassword(CORE, 'abcd1234')).rejects.toThrow(/at least 10/);
  });

  it('keeps the hash out of the list the admin UI renders', async () => {
    const { service } = build([{ phone: '9000000001', type: 'admin', active: true }]);
    await service.setPassword('9000000001', 'correct-horse-battery');

    expect(JSON.stringify(await service.list())).not.toContain('scrypt$');
  });
});
