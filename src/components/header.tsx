import Link from "next/link";
import { site } from "@/lib/site";
import { HeaderTheme } from "./header-theme";
import { LinkedInIcon, MailIcon } from "./icons";
import { NavLinks } from "./nav-links";

export function Header() {
  return (
    <header className="header sticky top-0 z-40 border-b border-line/70 bg-background transition-colors duration-300">
      <HeaderTheme />
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-6">
        <Link
          href="/"
          aria-label={site.name}
          className="font-serif text-lg leading-none font-bold whitespace-nowrap min-[400px]:text-xl sm:text-2xl text-(--wordmark) lowercase transition-colors duration-300"
        >
          tushar hudkar
        </Link>
        <nav aria-label="Main" className="flex items-center gap-5 text-sm">
          <NavLinks />
          {/* On phones the icons give way to the text links; LinkedIn and email are also in the hero and footer. */}
          <div className="hidden items-center gap-2 sm:flex">
            <a
              href={site.linkedin || "#"}
              target={site.linkedin ? "_blank" : undefined}
              rel="noreferrer"
              aria-label="LinkedIn"
              className="grid size-9 place-items-center rounded-md text-muted transition-colors hover:bg-line/50 hover:text-foreground"
            >
              <LinkedInIcon />
            </a>
            <a
              href={`mailto:${site.email}`}
              aria-label="Email"
              className="grid size-9 place-items-center rounded-md text-muted transition-colors hover:bg-line/50 hover:text-foreground"
            >
              <MailIcon />
            </a>
          </div>
        </nav>
      </div>
    </header>
  );
}
