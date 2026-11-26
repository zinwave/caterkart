// src/components/pageIntro/index.jsx
import React from "react";

/**
 * Page heading for the CaterBox flow — Figma 1:2799.
 *
 * The eyebrow sits ABOVE the title (it used to sit under it), the title is
 * two-tone, and the badge is pulled to the right edge on the same baseline.
 * `title` accepts a node as well as a string so a page can colour part of it;
 * `subtitle` is the eyebrow.
 *
 * Only /create-menu mounts this, so the SCSS it used to carry is gone.
 */
const PageIntro = ({ title, subtitle, badge, className = "" }) => (
  <section className={`flex flex-wrap items-end justify-between gap-4 ${className}`.trim()}>
    <div className="flex min-w-0 flex-col gap-1">
      {subtitle && (
        <p className="text-[11px] font-bold uppercase tracking-[0.55px] text-ck-dlgHint">
          {subtitle}
        </p>
      )}
      {title && (
        <h1 className="text-[28px] font-extrabold leading-[1.18] tracking-[-0.84px] text-ck-signInk sm:text-[34px] sm:tracking-[-1.02px] lg:text-[44px] lg:leading-[52px] lg:tracking-[-1.32px]">
          {title}
        </h1>
      )}
    </div>

    {badge != null && badge !== "" && (
      <div className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-ck-signBadge/60 px-4 py-1 text-base font-semibold tracking-[-0.08px] text-ck-cbBtnInk shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
        {badge}
      </div>
    )}
  </section>
);

export default React.memo(PageIntro);
