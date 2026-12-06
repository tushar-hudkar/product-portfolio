"use client";

import { Bell, ChevronDown, CircleHelp, Wallet, Menu, PanelLeftClose, PanelLeftOpen, Plus, Settings, X } from "../components/icons";
import { Avatar, IconButton } from "../components/ui";
import { useProfile } from "../data/profile";
import { useStore } from "../store";

type Props = {
  menuOpen: boolean;
  onMenu: () => void;
  /** Desktop only: sidebar hidden, and the toggle for it. */
  collapsed?: boolean;
  onToggleSidebar?: () => void;
  onHome: () => void;
  onAction: (id: string, label: string) => void;
};

export function Header({ menuOpen, onMenu, collapsed, onToggleSidebar, onHome, onAction }: Props) {
  const { credits } = useStore().state;
  const { user } = useProfile();
  return (
    <header className="pm-header">
      <div className="pm-header__start">
        <IconButton label={menuOpen ? "Close menu" : "Open menu"} className="pm-header__menu" onClick={onMenu}>
          {menuOpen ? <X /> : <Menu />}
        </IconButton>
        {onToggleSidebar && (
          <IconButton
            label={collapsed ? "Show sidebar" : "Hide sidebar"}
            className="pm-header__toggle"
            aria-expanded={!collapsed}
            aria-controls="pm-sidebar"
            onClick={onToggleSidebar}
          >
            {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
          </IconButton>
        )}
        <button className="pm-logo" onClick={onHome} aria-label="Dresma home">
          <span className="pm-logo__mark" aria-hidden="true" />
        </button>
      </div>

      <div className="pm-header__end">
        <div className="pm-credits">
          <Wallet className="pm-credits__icon" aria-hidden="true" />
          <span>
            <strong key={credits} className="pm-credits__num">{credits.toFixed(2)}</strong> <span className="pm-credits__unit">credits</span>
          </span>
          <button className="pm-credits__add" aria-label="Buy credits" onClick={() => onAction("credits", "Buying credits")}>
            <Plus aria-hidden="true" />
          </button>
        </div>
        <IconButton label="Help" className="pm-hide-sm" onClick={() => onAction("help", "Help centre")}>
          <CircleHelp />
        </IconButton>
        <IconButton label="Settings" className="pm-hide-sm" onClick={() => onAction("settings", "Settings")}>
          <Settings />
        </IconButton>
        <IconButton label="Notifications, 2 unread" dot onClick={() => onAction("notifications", "Notifications")}>
          <Bell />
        </IconButton>
        <button className="pm-account" aria-label={`Account: ${user.name}`} onClick={() => onAction("account", "Account menu")}>
          <Avatar name={user.name} size={30} />
          <ChevronDown aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
