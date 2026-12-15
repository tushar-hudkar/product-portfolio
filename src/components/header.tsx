import { site } from "@/lib/site";
import { HeaderTheme } from "./header-theme";
import { LinkedInIcon, MailIcon } from "./icons";
import { NavLinks } from "./nav-links";
import { ThMark } from "./th-mark";
import { HeaderName, HomeLink } from "./header-name";

export function Header() {
  return (
    <header className="header sticky top-0 z-40 border-b border-line/70 bg-background transition-colors duration-300">
      <HeaderTheme />
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-6">
        <HomeLink label={`${site.name}, home`} className="flex h-10 items-center gap-2">
          {/* 32px mark, 8px gap: about 2.2x the name's letter height, so mark and name read as one unit. */}
          <ThMark size={32} />
          <HeaderName />
        </HomeLink>
        <nav aria-label="Main" className="flex items-center gap-5 text-sm">
          <NavLinks />
          {/* On phones the icons give way to the text links; LinkedIn and email are also in the hero and footer. */}
          <div className="hidden items-center gap-2 sm:flex">
            <a
              href={site.linkedin || "#"}
              target={site.linkedin ? "_blank" : undefined}
              rel="noreferrer"
              aria-label="LinkedIn"
              className="grid size-9 place-items-center rounded-md text-muted transition-colors hover:bg-line/50 hover:text-brand"
            >
              <LinkedInIcon />
            </a>
            <a
              href={`mailto:${site.email}`}
              aria-label="Email"
              className="grid size-9 place-items-center rounded-md text-muted transition-colors hover:bg-line/50 hover:text-brand"
            >
              <MailIcon />
            </a>
          </div>
        </nav>
      </div>
    </header>
  );
}
