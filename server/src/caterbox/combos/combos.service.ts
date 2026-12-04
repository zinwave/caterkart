import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { sanitizeDeep as sanitize, toObjectId } from '../common/utils';

const COLLECTION = 'Combos';

@Injectable()
export class CombosService {
  private readonly logger = new Logger(CombosService.name);

  constructor(@InjectConnection() private readonly connection: Connection) {}

  private get coll() {
    return this.connection.collection(COLLECTION);
  }

  private toList(v: any): string[] {
    if (Array.isArray(v)) return v.map((s) => String(s).trim()).filter(Boolean);
    if (typeof v === 'string') return v.split(',').map((s) => s.trim()).filter(Boolean);
    return [];
  }

  // choice options: each is a selectable dish with an optional add-on price
  //   { name, price }   (price is added on top of the combo's base price)
  private toOptions(v: any): Array<{ name: string; price: number }> {
    if (typeof v === 'string') {
      return this.toList(v).map((name) => ({ name, price: 0 }));
    }
    if (!Array.isArray(v)) return [];
    return v
      .map((o) =>
        typeof o === 'string'
          ? { name: o.trim(), price: 0 }
          : { name: String(o?.name || '').trim(), price: Number(o?.price) || 0 },
      )
      .filter((o) => o.name);
  }

  private normalize(data: Record<string, any>): Record<string, any> {
    const doc = sanitize(data) || {};
    delete doc._id;
    if (doc.boxType != null) doc.boxType = Number(doc.boxType) || 0;
    if (doc.price != null) doc.price = Number(doc.price) || 0;

    // a combo can belong to several meal slots (e.g. Breakfast + Lunch/Dinner).
    // accept either mealSlots[] or a legacy single mealSlot.
    const slots = Array.isArray(doc.mealSlots)
      ? doc.mealSlots
      : doc.mealSlot
        ? [doc.mealSlot]
        : [];
    doc.mealSlots = slots.map((s: any) => String(s).trim()).filter(Boolean);
    doc.mealSlot = doc.mealSlots[0] || ''; // keep for legacy readers / sorting
    doc.vendor = String(doc.vendor || '').trim(); // supplier behind this combo

    // items: each entry is either a fixed dish or a choosable slot
    //   { kind: 'fixed',  name }
    //   { kind: 'choice', label, category, options: [{ name, price }] }
    const items = Array.isArray(doc.items) ? doc.items : [];
    doc.items = items.map((it: any) => {
      if (typeof it === 'string') return { kind: 'fixed', name: it.trim() };
      const kind = it && it.kind === 'choice' ? 'choice' : 'fixed';
      if (kind === 'choice') {
        return {
          kind,
          label: String(it.label || '').trim(),
          category: String(it.category || '').trim(),
          options: this.toOptions(it.options),
        };
      }
      return { kind: 'fixed', name: String(it.name || '').trim() };
    });

    // items included free with every box (tissues, cutlery, water, …)
    doc.commonItems = this.toList(doc.commonItems);
    // optional paid extras the customer can add (dessert, soft drink, …)
    doc.addOns = this.toOptions(doc.addOns);

    // Is the whole box vegetarian? Defaults to true: every combo written
    // before this field existed is veg, so absent must not mean "unknown" or
    // a pure-veg customer would suddenly be shown the entire catalogue.
    doc.veg = doc.veg === false || doc.veg === 'false' ? false : true;

    if (doc.active === undefined) doc.active = true;
    return doc;
  }

  /**
   * The vendors who can cook for an area, as a name list for a `$in`.
   *
   * Returns null — meaning "do not filter" — when the area is unknown or no
   * vendor claims it. A mis-seeded `serviceAreas` should not silently empty
   * the whole menu; serviceability already refuses the order upstream when an
   * area genuinely has no kitchen behind it.
   */
  private async vendorsForArea(area?: string): Promise<string[] | null> {
    if (!area) return null;
    const rows = await this.connection
      .collection('Vendors')
      .find({ serviceAreas: area, active: { $ne: false } }, { projection: { name: 1 } })
      .toArray();
    const names = rows.map((v) => v.name).filter(Boolean);
    return names.length ? names : null;
  }

  /** Combos a given area + diet can actually be served, as a mongo filter. */
  private async scopeFor(area?: string, veg?: boolean): Promise<Record<string, any>> {
    // Deliberately NOT filtering on `active` here. The admin console lists
    // combos through the same route and has to see the inactive ones to
    // switch them back on; the storefront drops them client-side, and
    // availability() applies the filter itself.
    const q: Record<string, any> = {};
    if (veg === true) q.veg = { $ne: false };
    const names = await this.vendorsForArea(area);
    if (names) {
      // A combo with no vendor yet is unassigned, not un-servable — keep it
      // visible rather than making new catalogue entries vanish.
      q.$and = [
        { $or: [{ vendor: { $in: names } }, { vendor: '' }, { vendor: { $exists: false } }] },
      ];
    }
    return q;
  }

  /**
   * Which meal slots — and which box sizes within each — can actually be
   * served for this area and diet. Drives the configure screen, which
   * disables the options that would otherwise lead to an empty menu.
   *
   *   { "Breakfast": [3, 8], "Lunch/Dinner": [3], "Snacks": [] }
   *
   * The diet rule is not the same as the list filter, and that is the point:
   *   "veg"   — needs at least one vegetarian box
   *   "mixed" — needs at least one of EACH, because the menu step asks a
   *             mixed order to choose a veg box and a non-veg box
   *             separately. A slot with six veg boxes and no non-veg one
   *             cannot complete that order, so it is not offered.
   */
  async availability(
    filter: { area?: string; diet?: 'veg' | 'mixed' } = {},
  ): Promise<Record<string, number[]>> {
    try {
      // Scope by area only — both sides are needed to judge a mixed order,
      // so the veg filter cannot be pushed into the query here.
      const q = { ...(await this.scopeFor(filter.area)), active: { $ne: false } };
      const rows = await this.coll
        .find(q, { projection: { mealSlots: 1, mealSlot: 1, boxType: 1, veg: 1 } })
        .toArray();

      // key -> { veg, nonVeg } counts
      const seen = new Map<string, { veg: number; nonVeg: number }>();
      for (const r of rows) {
        const slots: string[] = Array.isArray(r.mealSlots) && r.mealSlots.length
          ? r.mealSlots
          : r.mealSlot
            ? [r.mealSlot]
            : [];
        const box = Number(r.boxType) || 0;
        if (!box) continue;
        for (const slot of slots) {
          if (!slot) continue;
          const k = `${slot}\u0000${box}`;
          const cur = seen.get(k) || { veg: 0, nonVeg: 0 };
          if (r.veg === false) cur.nonVeg += 1;
          else cur.veg += 1;
          seen.set(k, cur);
        }
      }

      const ok = ({ veg, nonVeg }: { veg: number; nonVeg: number }) =>
        filter.diet === 'mixed'
          ? veg > 0 && nonVeg > 0
          : filter.diet === 'veg'
            ? veg > 0
            : veg + nonVeg > 0;

      const out: Record<string, number[]> = {};
      for (const [k, counts] of seen) {
        if (!ok(counts)) continue;
        const [slot, box] = k.split('\u0000');
        (out[slot] ||= []).push(Number(box));
      }
      for (const slot of Object.keys(out)) out[slot].sort((a, b) => a - b);
      return out;
    } catch (err) {
      this.logger.error('Failed to compute combo availability', err);
      throw new InternalServerErrorException('Failed to compute combo availability');
    }
  }

  async list(
    filter: { mealSlot?: string; boxType?: number; veg?: boolean; area?: string } = {},
  ): Promise<any[]> {
    try {
      // Same scope the availability map is built from, so a slot the
      // configure screen offered never opens onto an empty menu.
      const q: Record<string, any> = await this.scopeFor(filter.area, filter.veg);
      // match combos whose mealSlots[] contains the slot (or legacy mealSlot).
      if (filter.mealSlot) {
        q.$or = [{ mealSlots: filter.mealSlot }, { mealSlot: filter.mealSlot }];
      }
      if (filter.boxType != null && !Number.isNaN(Number(filter.boxType))) {
        q.boxType = Number(filter.boxType);
      }
      return await this.coll
        .find(q)
        .sort({ mealSlot: 1, boxType: 1, name: 1 })
        .toArray();
    } catch (err) {
      this.logger.error('Failed to list combos', err);
      throw new InternalServerErrorException('Failed to list combos');
    }
  }

  async create(data: Record<string, any>): Promise<any> {
    if (!data || typeof data !== 'object') throw new BadRequestException('Invalid combo');
    try {
      const doc = { ...this.normalize(data), createdAt: new Date(), updatedAt: new Date() };
      const res = await this.coll.insertOne(doc as any);
      return { _id: res.insertedId, ...doc };
    } catch (err) {
      this.logger.error('Failed to create combo', err);
      throw new InternalServerErrorException('Failed to create combo');
    }
  }

  async update(id: string, data: Record<string, any>): Promise<any> {
    try {
      const _id = toObjectId(id);
      const patch = { ...this.normalize(data), updatedAt: new Date() };
      await this.coll.updateOne({ _id } as any, { $set: patch });
      return await this.coll.findOne({ _id } as any);
    } catch (err) {
      this.logger.error('Failed to update combo', err);
      throw new InternalServerErrorException('Failed to update combo');
    }
  }

  async remove(id: string): Promise<{ ok: boolean }> {
    try {
      const _id = toObjectId(id);
      await this.coll.deleteOne({ _id } as any);
      return { ok: true };
    } catch (err) {
      this.logger.error('Failed to delete combo', err);
      throw new InternalServerErrorException('Failed to delete combo');
    }
  }
}
