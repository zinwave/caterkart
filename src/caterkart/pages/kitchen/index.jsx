import React from "react";
import { Link } from "react-router-dom";
import Seo from "../../../components/Seo";
import { SITE_URL } from "../../../lib/seo";
import Wrapper from "../../components/wrapper";
import "./styles.scss";

/*
  Auto-load every image in assets/kitchen at build time. Dropping a new photo
  into that folder adds it to the gallery — no code changes needed.

  `import.meta.glob`, not `require.context`: the latter is a webpack API, and
  this app builds with Vite. It survived the move from the original CRA app
  because the bundler leaves the call in place rather than failing the build —
  so this page compiled fine and then threw "require is not defined" the moment
  the route was opened. Nothing else in the codebase still uses it.
*/
const MODULES = import.meta.glob("../../assets/kitchen/*.{jpg,jpeg,png,webp}", {
  eager: true,
  query: "?url",
  import: "default",
});

// "food_production_area.jpeg" -> "Food Production Area"
const titleFromFile = (path) =>
  path
    .replace(/^.*\//, "")
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();

const GALLERY = Object.entries(MODULES)
  .map(([key, src]) => ({ src, title: titleFromFile(key) }))
  .sort((a, b) => a.title.localeCompare(b.title));

export default function KitchenPage() {
  return (
    <Wrapper headertext="CaterKart" headerLeftType="back" wide>
      <Seo
        title="Our Kitchen"
        description="Take a look inside the FSSAI-licensed partner kitchens behind CaterKart — hygienic food-production, prep and cleaning areas, RO water and more."
        path="/our-kitchen"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "CaterKart",
          url: `${SITE_URL}/`,
          description:
            "A look inside the hygienic, FSSAI-licensed partner kitchens behind CaterKart.",
        }}
      />

      <div className="kitchenShell">
        <div className="kitchen">
          <header className="kitchen__hero">
            <span className="kitchen__eyebrow">Behind the food</span>
            <h1 className="kitchen__title">A look inside our partner kitchens</h1>
            <p className="kitchen__lead">
              Every CaterKart order is prepared in clean, FSSAI-licensed partner kitchens.
              Here&apos;s a transparent look at the spaces where your food is made.
            </p>
          </header>

          {GALLERY.length > 0 ? (
            <section className="kitchen__gallery" aria-label="Kitchen photos">
              {GALLERY.map((img) => (
                <figure className="kitchen__card" key={img.title}>
                  <div className="kitchen__media">
                    <img src={img.src} alt={img.title} loading="lazy" />
                  </div>
                  <figcaption className="kitchen__caption">{img.title}</figcaption>
                </figure>
              ))}
            </section>
          ) : (
            /*
              No photos in assets/kitchen yet. Say so plainly and give a way
              through — this page is reached from "View our kitchen photos",
              so silently rendering an empty grid would read as a bug.
            */
            <section className="kitchen__empty" aria-label="Kitchen photos">
              <p className="kitchen__emptyTitle">Photos are on their way</p>
              <p className="kitchen__emptyBody">
                We&apos;re shooting our partner kitchens now. In the meantime, every kitchen we
                work with is FSSAI-licensed, and we&apos;re happy to share its licence and a
                walkthrough on request.
              </p>
              <Link className="kitchen__emptyCta" to="/contact">
                Ask us about a kitchen →
              </Link>
            </section>
          )}
        </div>
      </div>
    </Wrapper>
  );
}
