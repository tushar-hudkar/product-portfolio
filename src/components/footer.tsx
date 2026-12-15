import Link from "next/link";
import { cacheLife } from "next/cache";
import { nav, site } from "@/lib/site";
import { CopyEmail } from "./copy-email";
import { FooterName } from "./footer-name";
import { ThMark } from "./th-mark";

// Cached at build time, so the year refreshes with each deploy.
async function currentYear() {
  "use cache";
  cacheLife("max");
  return new Date().getFullYear();
}

const pages = [{ label: "Home", href: "/" }, ...nav];

/**
 * Dark footer (the hero palette, via dark-scope): a closing line that echoes the hero ("understand" → "understood"),
 * the email as the main link, small link lists, and the name oversized along the bottom edge.
 */
export async function Footer() {
  const year = await currentYear();
  return (
    <footer className="dark-scope mt-32 overflow-hidden bg-background">
      <div className="mx-auto grid max-w-6xl gap-14 px-6 pt-24 lg:grid-cols-[1fr_auto]">
        <div>
          <p className="font-hand text-2xl text-brand">say hello</p>
          <h2 className="mt-2 max-w-3xl font-serif text-5xl text-foreground/80 leading-[1.05] tracking-tight sm:text-6xl">
            Got a complex product? Let&apos;s make it{" "}
            <em className="text-brand">understood.</em>
          </h2>
          {/* The email opens the mail app; Copy is there for visitors without one set up.
              On mouse devices Copy appears on hover (or keyboard focus); on touch screens it is always shown. */}
          <div className="email-row mt-10 flex w-fit flex-wrap items-center gap-x-6 gap-y-4">
            <a
              href={`mailto:${site.email}`}
              className="group inline-flex items-center gap-3 text-xl decoration-brand underline-offset-8 transition-colors hover:text-brand hover:underline sm:text-2xl"
            >
              {site.email}
              <span
                aria-hidden="true"
                className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1"
              >
                ↗
              </span>
            </a>
            <CopyEmail
              email={site.email}
              label="Copy"
              className="border-line text-muted hover:border-foreground hover:text-foreground copy-reveal"
            />
          </div>
          {/* Why to write: the roles from the hero, at the moment someone has finished looking at the work */}
          <p className="mt-5 text-sm text-muted">
            Open to {site.openTo.slice(0, -1).join(", ")} and{" "}
            {site.openTo.at(-1)} roles
          </p>
        </div>

        {/* Right column: the link lists, then the © line at the bottom, level with the "Open to" line on the left */}
        <div className="flex flex-col justify-between gap-12 text-sm lg:pt-10">
          <div className="flex gap-16">
            <nav aria-label="Footer">
              <p className="mb-4 text-xs tracking-widest text-muted uppercase">
                Pages
              </p>
              <ul className="space-y-2.5">
                {pages.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="text-muted transition-colors hover:text-brand"
                    >
                      <span className="weight-hover" data-text={l.label}>
                        {l.label}
                      </span>
                    </Link>
                  </li>
                ))}
                <li>
                  <a
                    href={site.resume || "#"}
                    target="_blank"
                    rel="noreferrer"
                    className="text-muted transition-colors hover:text-brand"
                  >
                    <span className="weight-hover" data-text="Resume">
                      Resume
                    </span>
                    <span aria-hidden="true" className="ml-1 inline-block">
                      ↗
                    </span>
                  </a>
                </li>
              </ul>
            </nav>
            <div>
              <p className="mb-4 text-xs tracking-widest text-muted uppercase">
                Elsewhere
              </p>
              <ul className="space-y-2.5">
                <li>
                  <a
                    href={site.linkedin || "#"}
                    target="_blank"
                    rel="noreferrer"
                    className="text-muted transition-colors hover:text-brand"
                  >
                    <span className="weight-hover" data-text="LinkedIn">
                      LinkedIn
                    </span>
                    <span aria-hidden="true" className="ml-1 inline-block">
                      ↗
                    </span>
                  </a>
                </li>
                <li>
                  <a
                    href={site.medium}
                    target="_blank"
                    rel="noreferrer"
                    className="text-muted transition-colors hover:text-brand"
                  >
                    <span className="weight-hover" data-text="Medium">
                      Medium
                    </span>
                    <span aria-hidden="true" className="ml-1 inline-block">
                      ↗
                    </span>
                  </a>
                </li>
              </ul>
            </div>
          </div>
          {/* The header's mark again as a small sign-off, so the page opens and closes on the same logo. */}
          <p className="flex items-center gap-1.5 text-xs text-muted">
            <ThMark size={20} />
            <span>
              © {year} {site.name}
            </span>
          </p>
        </div>
      </div>

      {/* The name, oversized as a faint outline and cropped slightly by the bottom edge; sized in vw, so it spans
          the width on every screen. It fills in with the site green around the cursor on hover. */}
      <FooterName name={site.name} />
    </footer>
  );
}
