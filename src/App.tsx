import { Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Seo from './components/Seo';
import Header from './components/Header';
import Footer from './components/Footer';
import ScrollToTop from './components/ScrollToTop';
import Home from './pages/Home';

/*
 * Route-level code splitting.
 *
 * Every page below used to be a static import, so a first visit to the home
 * page downloaded the whole app — the Swiggy ordering flow, the invoice
 * console, and all ten CaterKart-for-Work screens, which are behind a feature
 * flag that is currently off. CaterkartRoutes already split this way; this
 * brings the rest in line.
 *
 * Home is deliberately NOT lazy: it is the landing route and carries the LCP,
 * so a Suspense fallback there would trade a real paint for a spinner.
 */
const Create = lazy(() => import('./pages/Create'));
const GroupCart = lazy(() => import('./pages/GroupCart'));
const Addons = lazy(() => import('./pages/Addons'));
const Confirm = lazy(() => import('./pages/Confirm'));
const EventSummary = lazy(() => import('./pages/EventSummary'));
const Settle = lazy(() => import('./pages/Settle'));
const InviteGuest = lazy(() => import('./pages/InviteGuest'));
const Orders = lazy(() => import('./pages/Orders'));
const OrderDetail = lazy(() => import('./pages/OrderDetail'));
const PersonalLogin = lazy(() => import('./pages/PersonalLogin'));
const WorkLogin = lazy(() => import('./pages/WorkLogin'));
const WorkHome = lazy(() => import('./pages/WorkHome'));
const NewGroupOrder = lazy(() => import('./pages/NewGroupOrder'));
const GroupOrderManage = lazy(() => import('./pages/GroupOrderManage'));
const JoinOrder = lazy(() => import('./pages/JoinOrder'));
const Invoices = lazy(() => import('./pages/Invoices'));
const InvoiceDetail = lazy(() => import('./pages/InvoiceDetail'));
const BudgetSettings = lazy(() => import('./pages/BudgetSettings'));
const OperatorConsole = lazy(() => import('./pages/OperatorConsole'));
const OrganizationSettings = lazy(() => import('./pages/OrganizationSettings'));

import { CelebrationProvider } from './state/CelebrationContext';
import { SwiggyProvider } from './state/SwiggyContext';
import SwiggyGate from './components/SwiggyGate';
import { CorporateProvider, useCorporate } from './state/CorporateContext';
import { PersonalAuthProvider, usePersonalAuth } from './state/PersonalAuthContext';
import { WorkAuthProvider, useWorkAuth } from './state/WorkAuthContext';
import { caterkartRoutes } from './caterkart/CaterkartRoutes';
import Spinner from './components/Spinner';
import { AdminAuthProvider } from './caterkart/components/adminAuth/context.jsx';

/** Personal routes require a phone+OTP session; otherwise → /login. */
function RequirePersonal({ children }: { children: React.ReactNode }) {
  const { user } = usePersonalAuth();
  const loc = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  return <>{children}</>;
}

/**
 * Food routes additionally need a live Swiggy grant AND a delivery address —
 * both are hard requirements of the Swiggy MCP (every tool call needs a token,
 * and nearly every one needs an addressId), not UX niceties.
 */
function Food({ children }: { children: React.ReactNode }) {
  return (
    <RequirePersonal>
      <SwiggyGate>{children}</SwiggyGate>
    </RequirePersonal>
  );
}

/** Work routes require a work-email session; otherwise → /work/login. */
function RequireWork({ children }: { children: React.ReactNode }) {
  const { session } = useWorkAuth();
  const loc = useLocation();
  if (!session) return <Navigate to="/work/login" replace state={{ from: loc.pathname }} />;
  return <>{children}</>;
}

/** Holds /work pages until the backend snapshot has loaded, so their bodies
 *  never render against empty data. Doesn't block the consumer app. */
function WorkGate({ children }: { children: React.ReactNode }) {
  const { loading } = useCorporate();
  if (loading) {
    return (
      <div className="min-h-screen bg-surface-secondary grid place-items-center">
        <div className="flex items-center gap-2 text-ink-tertiary text-sm font-semibold">
          <Spinner />
          Loading workspace…
        </div>
      </div>
    );
  }
  return <>{children}</>;
}

/** Compose the work guard + data gate for every /work app route. */
function Work({ children }: { children: React.ReactNode }) {
  return (
    <RequireWork>
      <WorkGate>{children}</WorkGate>
    </RequireWork>
  );
}

function ChromeShell({ children }: { children: React.ReactNode }) {
  const loc = useLocation();

  // One header and one footer for the whole app — including the CaterBox
  // pages carried over from the CaterKart app, which used to bring their own
  // and so stacked a second header under this one.
  //
  // Two surfaces still supply their own chrome, because neither is the
  // consumer app:
  //  • /work/*    — the corporate console has WorkShell, its own nav and tabs
  //  • /invite/*  — a guest opens this with no account, so the profile menu
  //                 and address picker in the app header are useless to them
  // Routes that render their own header. /caterbox carries a CaterBox-specific
  // bar (logo, help, breadcrumb) that the global header does not, so the
  // global one would sit above a second bar and leave the page looking like
  // the mobile layout on a desktop screen.
  const ownHeader =
    loc.pathname.startsWith('/work') ||
    loc.pathname.startsWith('/invite/') ||
    loc.pathname === '/caterbox' ||
    loc.pathname.startsWith('/caterbox/');

  // …but the header and the footer are separate questions. CaterBox is still
  // the consumer app — the frames end on the same dark footer as the landing
  // page — so only the two surfaces that are NOT the consumer app drop it:
  // the corporate console, and the guest invite page where a marketing footer
  // is noise to someone who just wants to pick a dish.
  const ownFooter =
    loc.pathname.startsWith('/work') || loc.pathname.startsWith('/invite/');

  if (ownHeader) {
    return (
      <>
        <main>{children}</main>
        {!ownFooter && <Footer />}
      </>
    );
  }

  /**
   * Sign-in keeps the header but drops the footer.
   *
   * The frame (1:1934) shows the page as a single centred card on an empty
   * ground — a full marketing footer underneath turns a one-decision screen
   * into something to scroll past, and there is nothing on it a person
   * halfway through signing in wants.
   */
  const noFooter = loc.pathname === '/login';

  return (
    <>
      <Header />
      <main>{children}</main>
      {!noFooter && <Footer />}
    </>
  );
}

/**
 * Applies the default title, description and robots directive for whatever
 * route is currently rendered. Lives inside the Router so it can read the
 * location; see src/components/Seo.tsx for how `noindex` is decided.
 */
function RouteSeo() {
  return <Seo />;
}

export default function App() {
  return (
    // Order matters: CelebrationProvider reads the signed-in host from
    // PersonalAuth and the delivery address from Swiggy, so BOTH must wrap it.
    <SwiggyProvider>
      <PersonalAuthProvider>
        {/*
          Admin auth lives at the root, not around the /admin routes.

          Two things need it from outside those routes: the app header, which
          now carries the admin nav instead of a second header stacked under
          it, and /vendor/login — which sits outside the admin route tree and
          so was calling a no-op setProfile, authenticating the vendor and
          then bouncing them to the login form to do it again.
        */}
        <AdminAuthProvider>
        <CelebrationProvider>
          <CorporateProvider>
            <WorkAuthProvider>
              <ScrollToTop />
              {/*
                Baseline meta for EVERY route, applied once here rather than
                page by page. It derives `noindex` from the path, so a new
                private route — and in particular anything under /invite/,
                where the URL itself is the guest's credential — is excluded
                from search by default instead of by somebody remembering to
                add a prop. Pages that want richer tags render their own <Seo>,
                which Helmet applies on top of this one.
              */}
              <RouteSeo />
              <ChromeShell>
                <Suspense fallback={<Spinner />}>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/login" element={<PersonalLogin />} />

                  {/* ── Personal (auth + Swiggy grant + address) ── */}
                  <Route path="/create" element={<Food><Create /></Food>} />
                  <Route path="/group" element={<Food><GroupCart /></Food>} />
                  <Route path="/add-ons" element={<Food><Addons /></Food>} />
                  {/* Renamed for kebab-case; old link kept working. */}
                  <Route path="/addons" element={<Navigate to="/add-ons" replace />} />
                  <Route path="/confirm" element={<Food><Confirm /></Food>} />
                  <Route path="/event" element={<Food><EventSummary /></Food>} />
                  <Route path="/settle" element={<Food><Settle /></Food>} />
                  <Route path="/orders" element={<Food><Orders /></Food>} />
                  <Route path="/orders/:id" element={<Food><OrderDetail /></Food>} />
                  {/* Guests join via link without an account */}
                  <Route path="/invite/:token" element={<InviteGuest />} />

                  {/* ── CaterKart for Work (auth-gated console) ── */}
                  <Route path="/work/login" element={<WorkLogin />} />
                  <Route path="/work" element={<Work><WorkHome /></Work>} />
                  <Route path="/work/order" element={<Work><NewGroupOrder /></Work>} />
                  <Route path="/work/group/:id" element={<Work><GroupOrderManage /></Work>} />
                  <Route path="/work/join/:token" element={<Work><JoinOrder /></Work>} />
                  <Route path="/work/invoices" element={<Work><Invoices /></Work>} />
                  <Route path="/work/invoices/:id" element={<Work><InvoiceDetail /></Work>} />
                  <Route path="/work/settings" element={<Work><BudgetSettings /></Work>} />
                  <Route path="/work/organization" element={<Work><OrganizationSettings /></Work>} />
                  <Route path="/work/operations" element={<Work><OperatorConsole /></Work>} />
                  {/* Abbreviations expanded; old links kept working. */}
                  <Route path="/work/org" element={<Navigate to="/work/organization" replace />} />
                  <Route path="/work/ops" element={<Navigate to="/work/operations" replace />} />

                  {/* ── CaterBox (own kitchen) — deliberately outside `Food`,
                       so ordering from our own kitchen never asks for a
                       Swiggy login. See caterkart/CaterkartRoutes.tsx. ── */}
                  {caterkartRoutes}

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
                </Suspense>
              </ChromeShell>
            </WorkAuthProvider>
          </CorporateProvider>
        </CelebrationProvider>
        </AdminAuthProvider>
      </PersonalAuthProvider>
    </SwiggyProvider>
  );
}
