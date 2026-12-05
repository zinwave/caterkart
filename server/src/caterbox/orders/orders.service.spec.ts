import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Types } from 'mongoose';
import { OrdersService } from './orders.service';
import type { AuthUser } from '../auth/decorators';
import type { InvoicingService } from '../invoicing/invoicing.service';
import type { PricingService } from '../pricing/pricing.service';

/**
 * The mealbox flow identifies a customer by the phone number they proved with
 * an OTP. These tests pin that the number is taken from the token and nowhere
 * else — the body used to choose it, and the path used to choose whose history
 * was returned.
 */
describe('OrdersService — customer identity', () => {
  const CUSTOMER: AuthUser = { phone: '9876543210', isAdmin: false };
  const OTHER: AuthUser = { phone: '9000000001', isAdmin: false };
  const STAFF: AuthUser = { phone: '9111111111', isAdmin: true, type: 'admin' };
  const ID = new Types.ObjectId().toHexString();

  function build() {
    const created: any[] = [];
    const model: any = {
      create: jest.fn(async (doc: any) => {
        created.push(doc);
        return { ...doc, _id: ID, toObject: () => ({ ...doc, _id: ID }) };
      }),
      findById: jest.fn(),
      find: jest.fn(),
      findOne: jest.fn(),
      countDocuments: jest.fn(),
      findByIdAndUpdate: jest.fn(),
      findOneAndUpdate: jest.fn(),
    };
    const invoicing = { allocate: jest.fn() } as unknown as InvoicingService;
    const pricing = { computeOrderPricing: jest.fn().mockReturnValue({ total: 0 }) } as unknown as PricingService;
    const service = new OrdersService(model, invoicing, pricing);
    return { service, model, created };
  }

  /**
   * The smallest payload create() will accept: it insists an order contains
   * something and carries a real head count. Tests about identity shouldn't
   * have to restate that, so they spread this and override what they care
   * about.
   */
  const validOrder = (extra: Record<string, unknown> = {}) => ({
    date: '2026-12-01',
    people: 10,
    menu_sections: [{ title: 'Mains', items: [{ name: 'Veg Pulao', qty: 10 }] }],
    ...extra,
  });

  const orderDoc = (phone: string) => ({
    _id: ID,
    order: { customerData: { phone, name: 'Asha' } },
  });

  describe('create', () => {
    it('overwrites a client-supplied phone with the verified one', async () => {
      const { service, created } = build();

      await service.create(
        validOrder({ customerData: { name: 'Asha', phone: '9999999999' } }),
        CUSTOMER.phone,
      );

      expect(created[0].order.customerData.phone).toBe('9876543210');
    });

    it('refuses an order with no verified number behind it', async () => {
      const { service } = build();

      await expect(service.create(validOrder(), '')).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    /**
     * The idempotency key is client-chosen and the unique index is global, so
     * without namespacing, a guessed key would return another customer's order.
     */
    it('namespaces the idempotency key to the customer', async () => {
      const { service, model } = build();
      model.findOneAndUpdate.mockReturnValue({
        lean: () => ({ exec: async () => ({ _id: ID }) }),
      });

      await service.create(validOrder({ idempotencyKey: 'checkout-1' }), CUSTOMER.phone);

      expect(model.findOneAndUpdate.mock.calls[0][0]).toEqual({
        idempotencyKey: '9876543210:checkout-1',
      });
    });
  });

  describe('findByIdFor', () => {
    it('gives a customer their own order', async () => {
      const { service, model } = build();
      model.findById.mockReturnValue({ lean: () => ({ exec: async () => orderDoc('9876543210') }) });

      await expect(service.findByIdFor(ID, CUSTOMER)).resolves.toMatchObject({ _id: ID });
    });

    it("hides another customer's order behind a null, not a 403", async () => {
      const { service, model } = build();
      model.findById.mockReturnValue({ lean: () => ({ exec: async () => orderDoc('9876543210') }) });

      await expect(service.findByIdFor(ID, OTHER)).resolves.toBeNull();
    });

    it('lets staff read any order', async () => {
      const { service, model } = build();
      model.findById.mockReturnValue({ lean: () => ({ exec: async () => orderDoc('9876543210') }) });

      await expect(service.findByIdFor(ID, STAFF)).resolves.toMatchObject({ _id: ID });
    });
  });

  describe('findByPhoneFor', () => {
    it('refuses to hand a customer somebody else’s order history', async () => {
      const { service } = build();

      await expect(service.findByPhoneFor('9000000001', CUSTOMER)).rejects.toBeInstanceOf(
        ForbiddenException,
      );
    });

    it('accepts the same number written with a country code', async () => {
      const { service, model } = build();
      model.find.mockReturnValue({
        sort: () => ({ lean: () => ({ exec: async () => [] }) }),
      });

      await expect(service.findByPhoneFor('+919876543210', CUSTOMER)).resolves.toEqual([]);
    });

    it('lets staff look up any customer', async () => {
      const { service, model } = build();
      model.find.mockReturnValue({
        sort: () => ({ lean: () => ({ exec: async () => [orderDoc('9000000001')] }) }),
      });

      await expect(service.findByPhoneFor('9000000001', STAFF)).resolves.toHaveLength(1);
    });
  });
});

/**
 * A vendor-admin carries `isAdmin: true`, which used to mean "sees everything":
 * the order book came back unfiltered and the ops console hid the other rows in
 * the browser, so every supplier was *sent* every customer's name, phone and
 * address plus rival vendors' payout figures. These pin the filtering where it
 * belongs.
 */
describe('OrdersService — vendor scoping', () => {
  const ADMIN: AuthUser = { phone: '9111111111', isAdmin: true, type: 'admin' };
  const VENDOR: AuthUser = {
    phone: '9222222222', isAdmin: true, type: 'vendor', vendorName: 'Anna.s Kitchen',
  };
  const NAMELESS: AuthUser = { phone: '9333333333', isAdmin: true, type: 'vendor' };
  const CUSTOMER: AuthUser = { phone: '9876543210', isAdmin: false };
  const ID = new Types.ObjectId().toHexString();

  const mine = { _id: ID, vendor: 'anna.s kitchen', order: { customerData: { phone: '9876543210' } } };
  const theirs = { _id: ID, vendor: 'Other Caterers', order: { customerData: { phone: '9876543210' } } };

  function build(doc: any = null, list: any[] = []) {
    const captured: any[] = [];
    const model: any = {
      findById: jest.fn(() => ({ lean: () => ({ exec: async () => doc }) })),
      find: jest.fn((filter: any) => {
        captured.push(filter);
        const leaf = { lean: () => ({ exec: async () => list }) };
        return {
          // findAll chains .sort().skip().limit().lean(); findByPhone chains
          // .sort().lean(). One shape serves both.
          sort: () => ({ ...leaf, skip: () => ({ limit: () => leaf }) }),
          ...leaf,
        };
      }),
      countDocuments: jest.fn(() => ({ exec: async () => list.length })),
    };
    const service = new OrdersService(
      model,
      { allocate: jest.fn() } as unknown as InvoicingService,
      { computeOrderPricing: jest.fn() } as unknown as PricingService,
    );
    return { service, captured };
  }

  describe('findAll', () => {
    it('does not filter for a full admin', async () => {
      const { service, captured } = build();
      await service.findAll({}, ADMIN);
      expect(captured[0]).toEqual({});
    });

    it('restricts a vendor to their own orders', async () => {
      const { service, captured } = build();
      await service.findAll({}, VENDOR);
      expect(captured[0].$or).toBeDefined();
      // Matched case-insensitively, and the name is regex-escaped so a dot
      // cannot act as a wildcard onto another vendor's rows.
      const [clause] = captured[0].$or;
      expect(clause.vendor.flags).toContain('i');
      expect(clause.vendor.test('Anna.s Kitchen')).toBe(true);
      expect(clause.vendor.test('AnnaXs Kitchen')).toBe(false);
    });

    it('keeps a status filter alongside the vendor scope', async () => {
      const { service, captured } = build();
      await service.findAll({ status: 'delivered' }, VENDOR);
      expect(captured[0].status).toBe('delivered');
      expect(captured[0].$or).toBeDefined();
    });

    it('matches NOTHING for a vendor with no name, rather than everything', async () => {
      const { service, captured } = build();
      await service.findAll({}, NAMELESS);
      expect(captured[0]).toEqual({ _id: { $in: [] } });
    });
  });

  describe('findByIdFor', () => {
    it('gives a vendor their own order', async () => {
      const { service } = build(mine);
      await expect(service.findByIdFor(ID, VENDOR)).resolves.toMatchObject({ _id: ID });
    });

    it("answers 404, not 403, for another vendor's order", async () => {
      const { service } = build(theirs);
      // null → the controller raises NotFound, so an id cannot be probed.
      await expect(service.findByIdFor(ID, VENDOR)).resolves.toBeNull();
    });

    it('still gives a full admin any order', async () => {
      const { service } = build(theirs);
      await expect(service.findByIdFor(ID, ADMIN)).resolves.toMatchObject({ _id: ID });
    });
  });

  describe('findByPhoneFor', () => {
    it('returns only the vendor\'s own orders for that number', async () => {
      const { service } = build(null, [mine, theirs]);
      const rows = await service.findByPhoneFor('9876543210', VENDOR);
      expect(rows).toHaveLength(1);
      expect(rows[0].vendor).toBe('anna.s kitchen');
    });

    it('returns everything for a full admin', async () => {
      const { service } = build(null, [mine, theirs]);
      await expect(service.findByPhoneFor('9876543210', ADMIN)).resolves.toHaveLength(2);
    });

    it("still refuses a customer another person's number", async () => {
      const { service } = build(null, []);
      await expect(service.findByPhoneFor('9000000009', CUSTOMER)).rejects.toBeInstanceOf(
        ForbiddenException,
      );
    });
  });
});
