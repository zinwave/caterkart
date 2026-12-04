// src/pages/admin/OrdersPage.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Wrapper from "../../components/wrapper";
import { formatDateShort } from "../../utils/util";
import { fetchAllOrders } from '../../services/order';
import { fetchVendors } from '../../services/vendors';
import { commissionPctFor, splitOrderEconomics } from '../../services/pricing';
import { useAdminAuth, isVendor } from '../../components/adminAuth/context';
import "./styles.scss";

const STATUS_FILTERS = [
  { key: "all", label: "All" },
  { key: "new", label: "New" },
  { key: "confirmed", label: "Confirmed" },
  { key: "contacted", label: "Contacted" },
  { key: "advance paid", label: "Advance paid" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
];

export default function OrdersPage() {
  const navigate = useNavigate();
  const { profile } = useAdminAuth();
  const vendorScope = isVendor(profile) ? (profile.vendorName || profile.name || '') : null;
  const [orders, setOrders] = useState([]);
  const [vendorsList, setVendorsList] = useState([]);
  const [statusFilter, setStatusFilter] = useState(vendorScope ? "delivered" : "all");
  const [query, setQuery] = useState("");
  const [vendorFilter, setVendorFilter] = useState("all");
  const [mealFilter, setMealFilter] = useState("all");
  // Default: newest event first — the next thing to cook is the thing to see.
  const [sort, setSort] = useState({ key: "event", dir: "desc" });
  const [grouped, setGrouped] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchOrders = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAllOrders();
      // API returns { data, page, limit, total }; tolerate legacy array shape.
      const list = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
      setOrders(list);
    } catch (err) {
      console.error("Failed fetching orders", err);
      setError(err?.response?.data?.message || err?.message || 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  // Vendors carry the per-product-line CaterKart commission %, needed to derive
  // each order's commission & vendor payout for the table columns.
  useEffect(() => {
    let alive = true;
    fetchVendors()
      .then((l) => { if (alive) setVendorsList(Array.isArray(l) ? l : []); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const onRefresh = () => fetchOrders();

  // Vendors have no order-details page (it is an operator tool — see the
  // route comment), so their rows are inert rather than links to a redirect.
  const openOrder = (orderId) => {
    if (vendorScope) return;
    navigate(`/admin/orders/${orderId}`);
  };

  /** Every order that passes the vendor scope — the pool facets count against. */
  const scoped = useMemo(() => {
    const list = orders || [];
    if (!vendorScope) return list;
    // Vendors only ever see their own delivered orders.
    const needle = vendorScope.toLowerCase();
    return list.filter((o) => {
      const status = o.status || o.order?.status || "new";
      if (status !== "delivered") return false;
      return (
        (o.vendor || o.vendorName || o.order?.vendor || "").toLowerCase() === needle ||
        JSON.stringify(o).toLowerCase().includes(needle)
      );
    });
  }, [orders, vendorScope]);

  // Date the order was received/created (audit trail).
  const getReceivedDate = (o) => {
    const d = o.createdAt || o.createdDate || o.date;
    return d ? formatDateShort(d) : "-";
  };

  // Event / delivery date with time of delivery.
  const getEventDateTime = (o) => {
    const raw = o.order?.date || o.date;
    if (!raw) return "-";
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return "-";
    const hasTime = d.getHours() !== 0 || d.getMinutes() !== 0;
    const time = hasTime ? d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true }) : "";
    return { date: formatDateShort(raw), time };
  };

  const getEventType = (o) => {
    return (o.order?.eventType || o.eventType || "-").toString();
  };

  // Meal slot: breakfast / lunch / dinner / snacks (from the diet config).
  const getMealSlot = (o) => {
    const dc = o.order?.dietConfig || o.dietConfig || {};
    const slot = dc.mealSlot || o.order?.mealSlot || o.mealSlot;
    return slot ? String(slot) : "-";
  };

  // Who placed it. The table had no customer column at all, which made it
  // impossible to answer "where is so-and-so's order" without opening rows
  // one by one — the single most common thing ops needs from this screen.
  const getCustomer = (o) => {
    const c = o.order?.customerData || o.customerData || {};
    return { name: (c.name || "").trim(), phone: (c.phone || "").trim() };
  };

  const getGuests = (o) => Number(o.order?.people ?? o.people ?? 0) || 0;

  const getArea = (o) =>
    o.order?.serviceArea || o.order?.customerData?.area || o.customerData?.area || "";

  /** Short, human-quotable handle for an order. */
  const getRef = (o) => {
    const id = o._id || o.order?.orderNumber || "";
    return id ? `#${String(id).slice(-6).toUpperCase()}` : "—";
  };

  const tsOf = (raw) => {
    const t = raw ? new Date(raw).getTime() : NaN;
    return Number.isFinite(t) ? t : 0;
  };
  const getReceivedTs = (o) => tsOf(o.createdAt || o.createdDate || o.date);
  const getEventTs = (o) => tsOf(o.order?.date || o.date);

  const getVendor = (o) => {
    const v = o.vendor || o.vendorName || o.order?.vendor || o.order?.vendorName;
    return v ? v.toString() : "-";
  };

  const getPriceNumeric = (o) => {
    // single source of truth for the order total; 0 when unknown.
    const priceObj = o.price || o.order?.price;
    if (!priceObj) return 0;
    const n = (priceObj._numeric && typeof priceObj._numeric.finalPrice === "number")
      ? priceObj._numeric.finalPrice
      : (typeof priceObj.finalPrice === "string" ? Number(priceObj.finalPrice.replace(/[^0-9.-]/g, "")) : NaN);
    return Number.isFinite(n) ? n : 0;
  };

  const formatINR = (n) => `₹${(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

  // Ex-GST food net for an order (mirrors the order-details bill): per item use the
  // negotiated discountedPrice when present, else unit price × quantity.
  const getFoodNet = (o) => {
    const inner = o.order || o;
    const priceObj = o.price || inner?.price || {};
    const numeric = priceObj._numeric || {};
    const menu = Array.isArray(inner?.menu_sections) ? inner.menu_sections : [];
    const gross = menu.reduce((acc, m) => {
      const qty = Number(m.quantity || 0);
      const unit = (m.unitPrice != null) ? Number(m.unitPrice) : (m.price && qty ? Number(m.price) / qty : 0);
      const line = (m.discountedPrice != null) ? Number(m.discountedPrice) : unit * qty;
      return acc + (Number.isFinite(line) ? line : 0);
    }, 0);
    // Subtract discounts that reduce what the customer pays but aren't reflected
    // in the per-item prices: the reusable-carrier saving and the admin's
    // negotiated discount. Keeps the commission base aligned with the real total.
    const carrierDiscount = Number(numeric.carrierDiscount || 0);
    const adminDiscount = Number(inner?.adminDiscount || 0);
    return Math.max(0, Math.round(gross - carrierDiscount - adminDiscount));
  };

  // Canonical economics for an order: CaterKart cut vs vendor payout, split by
  // the vendor's commission % across both the food value and the food GST.
  const getEconomics = (o) => {
    const inner = o.order || o;
    const vendorName = o.vendor || o.vendorName || inner?.vendor || inner?.vendorName || "";
    const vendorObj = (vendorsList || []).find((v) => v?.name === vendorName);
    const pct = commissionPctFor(vendorObj, inner?.mealType);
    return splitOrderEconomics(getFoodNet(o), pct);
  };

  // CaterKart commission revenue (ex GST). Its 18% GST is shown in the GST column.
  const getCommission = (o) => getEconomics(o).commission;

  // Combined GST CaterKart remits = food GST (5%) + commission GST (18%).
  const getGst = (o) => getEconomics(o).govtGst;

  // Vendor net payout = food value − commission − commission GST.
  // Reconciles as: Total = Commission + GST + Payout.
  const getPayout = (o) => getEconomics(o).payout;

  const getPriceDisplay = (o) => {
    const priceObj = o.price || o.order?.price;
    if (!priceObj) return "-";
    let n = (priceObj._numeric && typeof priceObj._numeric.finalPrice === "number")
      ? priceObj._numeric.finalPrice
      : (typeof priceObj.finalPrice === "string" ? Number(priceObj.finalPrice.replace(/[^0-9.-]/g, "")) : NaN);
    if (!Number.isFinite(n)) return "-";
    return formatINR(n);
  };

  // Group the (already date-sorted) list into month buckets, newest month first,
  // tallying order count + total amount per month for the accordion headers.
  const statusOf = (o) => o.status || o.order?.status || "new";

  /** Live counts behind each status pill, from the scoped pool. */
  const statusCounts = useMemo(() => {
    const c = { all: scoped.length };
    for (const o of scoped) {
      const k = statusOf(o);
      c[k] = (c[k] || 0) + 1;
    }
    return c;
  }, [scoped]);

  /** Vendor and meal options, built from the data rather than hard-coded. */
  const vendorOptions = useMemo(
    () => [...new Set(scoped.map(getVendor).filter((v) => v && v !== "-"))].sort(),
    [scoped],
  );
  const mealOptions = useMemo(
    () => [...new Set(scoped.map(getMealSlot).filter((m) => m && m !== "-"))].sort(),
    [scoped],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = scoped.filter((o) => {
      if (statusFilter !== "all" && statusOf(o) !== statusFilter) return false;
      if (vendorFilter !== "all" && getVendor(o) !== vendorFilter) return false;
      if (mealFilter !== "all" && getMealSlot(o) !== mealFilter) return false;
      if (!q) return true;
      // Searches the fields someone actually has to hand on a phone call:
      // the caller's name or number, the reference they were given, the
      // vendor, and the area.
      const { name, phone } = getCustomer(o);
      return [name, phone, getRef(o), getVendor(o), getArea(o), getEventType(o)]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });

    const dir = sort.dir === "asc" ? 1 : -1;
    const by = {
      received: (a, b) => (getReceivedTs(a) - getReceivedTs(b)) * dir,
      event: (a, b) => (getEventTs(a) - getEventTs(b)) * dir,
      customer: (a, b) => getCustomer(a).name.localeCompare(getCustomer(b).name) * dir,
      guests: (a, b) => (getGuests(a) - getGuests(b)) * dir,
      vendor: (a, b) => getVendor(a).localeCompare(getVendor(b)) * dir,
      total: (a, b) => (getPriceNumeric(a) - getPriceNumeric(b)) * dir,
      payout: (a, b) => (getPayout(a) - getPayout(b)) * dir,
      status: (a, b) => statusOf(a).localeCompare(statusOf(b)) * dir,
    }[sort.key];

    return by ? list.slice().sort(by) : list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scoped, statusFilter, vendorFilter, mealFilter, query, sort, vendorsList]);

  /** Click a header: first click sorts desc, clicking the same one flips it. */
  const toggleSort = (key) =>
    setSort((s) => ({ key, dir: s.key === key && s.dir === "desc" ? "asc" : "desc" }));

  const sortArrow = (key) => (sort.key !== key ? "" : sort.dir === "asc" ? " ▲" : " ▼");

  /** Totals for whatever is on screen right now. */
  const totals = useMemo(
    () =>
      filtered.reduce(
        (acc, o) => ({
          total: acc.total + getPriceNumeric(o),
          commission: acc.commission + getCommission(o),
          gst: acc.gst + getGst(o),
          payout: acc.payout + getPayout(o),
          guests: acc.guests + getGuests(o),
        }),
        { total: 0, commission: 0, gst: 0, payout: 0, guests: 0 },
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filtered, vendorsList],
  );

  const resetFilters = () => {
    setQuery("");
    setVendorFilter("all");
    setMealFilter("all");
    if (!vendorScope) setStatusFilter("all");
  };
  const filtersActive =
    query.trim() !== "" || vendorFilter !== "all" || mealFilter !== "all" ||
    (!vendorScope && statusFilter !== "all");

  /** Download what is on screen, for the finance hand-off. */
  const exportCsv = () => {
    const head = ["Ref", "Customer", "Phone", "Received", "Event", "Type", "Meal",
                  "Guests", "Vendor", "Area", "Total", "Commission", "GST", "Payout", "Status"];
    const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = filtered.map((o) => {
      const ev = getEventDateTime(o);
      const { name, phone } = getCustomer(o);
      return [
        getRef(o), name, phone, getReceivedDate(o),
        typeof ev === "string" ? ev : `${ev.date} ${ev.time}`.trim(),
        getEventType(o), getMealSlot(o), getGuests(o), getVendor(o), getArea(o),
        getPriceNumeric(o), getCommission(o), getGst(o), getPayout(o), statusOf(o),
      ].map(cell).join(",");
    });
    const blob = new Blob([[head.map(cell).join(","), ...rows].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `caterkart-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const monthGroups = useMemo(() => {
    const groups = [];
    const index = new Map();
    for (const o of filtered) {
      const raw = o.date || o.createdDate || o.order?.date;
      const d = raw ? new Date(raw) : null;
      const valid = d && !Number.isNaN(d.getTime());
      const key = valid ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}` : "undated";
      const label = valid ? d.toLocaleDateString("en-IN", { month: "long", year: "numeric" }) : "Undated";
      let g = index.get(key);
      if (!g) {
        g = { key, label, orders: [], total: 0 };
        index.set(key, g);
        groups.push(g);
      }
      g.orders.push(o);
      g.total += getPriceNumeric(o);
    }
    /*
     * Months stay newest-first whatever the rows are sorted by. Without this
     * the buckets came out in "whichever month happened to contain the first
     * row" order — sorting by total ascending put June above December purely
     * because June held the cheapest order, which reads as a bug.
     */
    groups.sort((a, b) => (a.key === "undated" ? 1 : b.key === "undated" ? -1 : b.key.localeCompare(a.key)));
    return groups;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtered]);

  /** A header cell that sorts. `show` blanks the labels on repeated heads. */
  const SortTh = ({ k, className = "", show = true, children }) => (
    <th
      className={`${className} ao-th--sort`.trim()}
      aria-sort={sort.key === k ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
    >
      {show ? (
        <button type="button" onClick={() => toggleSort(k)}>
          {children}
          <span className="ao-th__arrow">{sortArrow(k)}</span>
        </button>
      ) : null}
    </th>
  );

  /** One table body. Shared by the grouped and flat views so they cannot drift. */
  const OrdersTable = ({ rows, showHead = true }) => (
    <div className="ao-table-wrap">
      <table className="ao-table">
        {/*
          The table is `table-layout: fixed` so every month accordion lines
          up with the next. That makes a colgroup mandatory — without one the
          browser divides the width equally and every cell truncates. Widths
          are in px and sum to the table's min-width, so narrow screens
          scroll rather than crush.
        */}
        <colgroup>
          <col style={{ width: 216 }} />{/* customer  */}
          <col style={{ width: 92 }} />{/* received  */}
          <col style={{ width: 112 }} />{/* event     */}
          <col style={{ width: 150 }} />{/* type      */}
          <col style={{ width: 142 }} />{/* meal      */}
          <col style={{ width: 82 }} />{/* guests    */}
          {!vendorScope && <col style={{ width: 142 }} />}{/* vendor     */}
          <col style={{ width: 112 }} />{/* total      */}
          {!vendorScope && <col style={{ width: 124 }} />}{/* commission */}
          {!vendorScope && <col style={{ width: 96 }} />}{/* gst        */}
          <col style={{ width: 112 }} />{/* payout     */}
          <col style={{ width: 158 }} />{/* status     */}
        </colgroup>
        <thead>
          <tr>
            <SortTh k="customer" show={showHead}>Customer</SortTh>
            <SortTh k="received" show={showHead}>Received</SortTh>
            <SortTh k="event" show={showHead}>Event date</SortTh>
            <th>{showHead ? "Type" : ""}</th>
            <th>{showHead ? "Meal" : ""}</th>
            <SortTh k="guests" className="right" show={showHead}>Guests</SortTh>
            {!vendorScope && <SortTh k="vendor" show={showHead}>Vendor</SortTh>}
            <SortTh k="total" className="right" show={showHead}>Total</SortTh>
            {!vendorScope && <th className="right">{showHead ? "Commission" : ""}</th>}
            {!vendorScope && <th className="right">{showHead ? "GST" : ""}</th>}
            <SortTh k="payout" className="right" show={showHead}>Payout</SortTh>
            <SortTh k="status" show={showHead}>Status</SortTh>
          </tr>
        </thead>
        <tbody>
          {rows.map((o, idx) => {
            const id = o._id || (o.order && o.order.orderNumber);
            const status = statusOf(o);
            const { name, phone } = getCustomer(o);
            const ev = getEventDateTime(o);
            return (
              <tr
                key={id || `row-${idx}`}
                onClick={vendorScope ? undefined : () => openOrder(id)}
                tabIndex={vendorScope ? undefined : 0}
                style={vendorScope ? { cursor: "default" } : undefined}
                onKeyDown={vendorScope ? undefined : (e) => { if (e.key === "Enter") openOrder(id); }}
              >
                <td className="ao-cust">
                  <span className="ao-cust__name">{name || "—"}</span>
                  <span className="ao-cust__meta">
                    {phone || "no phone"} · {getRef(o)}
                  </span>
                </td>
                <td>{getReceivedDate(o)}</td>
                <td className="ao-event-dt">
                  {typeof ev === "string" ? ev : (
                    <>
                      <span className="ao-event-dt__date">{ev.date}</span>
                      {ev.time && <span className="ao-event-dt__time">{ev.time}</span>}
                    </>
                  )}
                </td>
                <td className="capitalize">{getEventType(o)}</td>
                <td className="capitalize ao-meal">{getMealSlot(o)}</td>
                <td className="right">{getGuests(o) || "—"}</td>
                {!vendorScope && <td className="ao-vendor">{getVendor(o)}</td>}
                <td className="right strong">{getPriceDisplay(o)}</td>
                {!vendorScope && <td className="right ao-commission">{formatINR(getCommission(o))}</td>}
                {!vendorScope && <td className="right ao-gst">{formatINR(getGst(o))}</td>}
                <td className="right ao-payout">{formatINR(getPayout(o))}</td>
                <td>
                  <span className={`ao-status ${status}`}>{status}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  return (
    <Wrapper headerLeftType="home" headertext="Orders" footer={false}>
      <div className="admin-orders-page">
        <header className="ao-header">
          <h1 className="ao-title">{vendorScope ? 'My Delivered Orders' : 'Orders'}</h1>
          <div className="ao-header-right">
            <span className="ao-count">
              {filtered.length} order{filtered.length === 1 ? "" : "s"}
            </span>
            <button className="ao-refresh" onClick={exportCsv} disabled={!filtered.length}>
              ⤓ Export CSV
            </button>
            <button className="ao-refresh" onClick={onRefresh} disabled={loading}>
              {loading ? "Refreshing…" : "↻ Refresh"}
            </button>
          </div>
        </header>

        {/* ── Toolbar: find, narrow, arrange ── */}
        <div className="ao-toolbar">
          <div className="ao-search">
            <span className="ao-search__icon" aria-hidden="true">⌕</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, phone, ref, vendor or area…"
              aria-label="Search orders"
            />
            {query && (
              <button type="button" className="ao-search__clear" onClick={() => setQuery("")} aria-label="Clear search">
                ×
              </button>
            )}
          </div>

          {!vendorScope && (
            <label className="ao-select">
              <span>Vendor</span>
              <select value={vendorFilter} onChange={(e) => setVendorFilter(e.target.value)}>
                <option value="all">All vendors</option>
                {vendorOptions.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </label>
          )}

          <label className="ao-select">
            <span>Meal</span>
            <select value={mealFilter} onChange={(e) => setMealFilter(e.target.value)}>
              <option value="all">All meals</option>
              {mealOptions.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </label>

          <label className="ao-check">
            <input type="checkbox" checked={grouped} onChange={(e) => setGrouped(e.target.checked)} />
            Group by month
          </label>

          {filtersActive && (
            <button type="button" className="ao-clear" onClick={resetFilters}>Clear filters</button>
          )}
        </div>

        {!vendorScope && (
          <div className="ao-filters" role="tablist" aria-label="Filter by status">
            {STATUS_FILTERS.map((s) => (
              <button
                key={s.key}
                type="button"
                role="tab"
                aria-selected={statusFilter === s.key}
                className={`ao-pill ${statusFilter === s.key ? "is-active" : ""}`}
                onClick={() => setStatusFilter(s.key)}
              >
                {s.label}
                <span className="ao-pill__n">{statusCounts[s.key] || 0}</span>
              </button>
            ))}
          </div>
        )}

        {error && <div className="ao-error">Error: {error}</div>}

        {loading ? (
          <div className="ao-state">Loading orders…</div>
        ) : filtered.length === 0 ? (
          <div className="ao-state">
            {filtersActive ? "No orders match these filters." : "No orders found."}
          </div>
        ) : (
          <>
            {grouped ? (
              <div className="ao-groups">
                {monthGroups.map((g) => (
                  <details key={g.key} className="ao-group" open>
                    <summary className="ao-group-head">
                      <span className="ao-group-month">
                        <span className="ao-chevron" aria-hidden="true">▾</span>
                        {g.label}
                      </span>
                      <span className="ao-group-meta">
                        <span className="ao-count">
                          {g.orders.length} order{g.orders.length === 1 ? "" : "s"}
                        </span>
                        <span className="ao-group-total">{formatINR(g.total)}</span>
                      </span>
                    </summary>
                    <OrdersTable rows={g.orders} />
                  </details>
                ))}
              </div>
            ) : (
              <div className="ao-groups">
                <div className="ao-group">
                  <OrdersTable rows={filtered} />
                </div>
              </div>
            )}

            {/* What the current view adds up to — the number ops reports. */}
            <div className="ao-totals">
              <span className="ao-totals__label">
                Showing {filtered.length} order{filtered.length === 1 ? "" : "s"}
                {totals.guests > 0 && ` · ${totals.guests.toLocaleString("en-IN")} guests`}
              </span>
              <span className="ao-totals__figs">
                <span><em>Total</em>{formatINR(totals.total)}</span>
                {!vendorScope && <span><em>Commission</em>{formatINR(totals.commission)}</span>}
                {!vendorScope && <span><em>GST</em>{formatINR(totals.gst)}</span>}
                <span><em>Payout</em>{formatINR(totals.payout)}</span>
              </span>
            </div>
          </>
        )}
      </div>
    </Wrapper>
  );
}