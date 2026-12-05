"use client";

import { useState } from "react";
import { ArrowRight, ChevronDown, ExternalLink, ShieldCheck } from "../components/icons";
import { cx } from "../components/ui";
import { navGroups, type NavItem, type ScreenId } from "./nav";

/**
 * Desktop sidebar visibility. Work screens (listing, product) start full-width with the
 * sidebar hidden; Home shows it. The toggle in the header overrides it until the user
 * next moves between Home and a work screen.
 */
export function useSidebarCollapse(isHome: boolean) {
  const [collapsed, setCollapsed] = useState(!isHome);
  const [wasHome, setWasHome] = useState(isHome);
  if (wasHome !== isHome) {
    setWasHome(isHome);
    setCollapsed(!isHome);
  }
  return [collapsed, () => setCollapsed((c) => !c)] as const;
}

type Props = {
  screen: ScreenId;
  open: boolean;
  collapsed?: boolean;
  onNavigate: (id: string, label: string) => void;
};

export function Sidebar({ screen, open, collapsed, onNavigate }: Props) {
  // Both groups start open, as in the wireframe.
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ "ai-tools": true, marketplace: true });

  // The product page lives under Amazon Listing.
  const current: ScreenId = screen === "product" ? "listing" : screen;
  const isActive = (item: NavItem) =>
    item.screen === current || item.children?.some((c) => c.screen === current);

  return (
    <aside id="pm-sidebar" className={cx("pm-sidebar", open && "is-open", collapsed && "is-collapsed")} aria-label="Main navigation">
      <nav className="pm-sidebar__nav">
        {navGroups.map((group, gi) => (
          <ul key={gi} className="pm-nav-group">
            {group.map((item) => {
              const Icon = item.icon;
              const active = isActive(item);
              if (item.children) {
                const isOpen = expanded[item.id];
                return (
                  <li key={item.id}>
                    <button
                      className={cx("pm-nav-item", active && "is-parent-active")}
                      aria-expanded={isOpen}
                      onClick={() => setExpanded((e) => ({ ...e, [item.id]: !e[item.id] }))}
                    >
                      <Icon className="pm-nav-item__icon" aria-hidden="true" />
                      <span className="pm-nav-item__label">{item.label}</span>
                      <ChevronDown className={cx("pm-nav-item__chev", isOpen && "is-open")} aria-hidden="true" />
                    </button>
                    {isOpen && (
                      <ul className="pm-nav-sub">
                        {item.children.map((child) => (
                          <li key={child.id}>
                            <button
                              className={cx("pm-nav-sub__item", child.screen === current && "is-active")}
                              aria-current={child.screen === current ? "page" : undefined}
                              onClick={() => onNavigate(child.id, child.label)}
                            >
                              {child.label}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              }
              return (
                <li key={item.id}>
                  <button
                    className={cx("pm-nav-item", active && "is-active")}
                    aria-current={active ? "page" : undefined}
                    onClick={() => onNavigate(item.id, item.label)}
                  >
                    <Icon className="pm-nav-item__icon" aria-hidden="true" />
                    <span className="pm-nav-item__label">{item.label}</span>
                    {item.external && <ExternalLink className="pm-nav-item__ext" aria-label="Opens in a new tab" />}
                  </button>
                </li>
              );
            })}
          </ul>
        ))}
      </nav>

      <div className="pm-sidebar__foot">
        <button className="pm-promo" onClick={() => onNavigate("custom-workflow", "Custom workflows")}>
          <span>
            <span className="pm-promo__title">Want a custom workflow?</span>
            <span className="pm-promo__text">Automate and scale with experts</span>
          </span>
          <ArrowRight aria-hidden="true" />
        </button>
        <button className="pm-sidebar__terms" onClick={() => onNavigate("terms", "Terms of Use")}>
          <ShieldCheck aria-hidden="true" />
          Terms of Use
          <ExternalLink aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
