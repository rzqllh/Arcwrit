import { CreditCard, FolderKanban, LogOut, Plus, Settings } from "lucide-react";
import type { PropsWithChildren } from "react";

import { navigate } from "../lib/navigation";

interface AppShellProps extends PropsWithChildren {
  email?: string;
  onSignOut(): Promise<void>;
}

export function AppShell({ children, email, onSignOut }: AppShellProps) {
  async function signOut() {
    await onSignOut();
    navigate("/", true);
  }

  return (
    <div className="app-shell" data-theme="builder">
      <aside className="app-sidebar">
        <a className="wordmark app-wordmark" href="/app">
          <img
            src="/favicon.png"
            alt=""
            width="28"
            height="28"
            className="brand-logo-img"
            aria-hidden="true"
          />
          <span className="brand-title">Rangkai</span>
        </a>
        <nav aria-label="Navigasi workspace">
          <a href="/app"><FolderKanban aria-hidden="true" /> Projects</a>
          <a href="/app/new"><Plus aria-hidden="true" /> Project baru</a>
        </nav>
        <div className="sidebar-bottom">
          <div className="account-plan">
            <span>Basic</span>
            <small>{email ?? "Akun Rangkai"}</small>
          </div>
          <a href="/app/billing" className="sidebar-action">
            <CreditCard aria-hidden="true" /> Paket & Langganan Pro
          </a>
          <a href="/app/settings/ai" className="sidebar-action">
            <Settings aria-hidden="true" /> Pengaturan AI & Kuota
          </a>
          <button type="button" className="sidebar-action" onClick={() => void signOut()}>
            <LogOut aria-hidden="true" /> Keluar
          </button>
        </div>
      </aside>
      <header className="mobile-app-header">
        <a className="wordmark app-wordmark" href="/app">
          <img
            src="/favicon.png"
            alt=""
            width="28"
            height="28"
            className="brand-logo-img"
            aria-hidden="true"
          />
          <span className="brand-title">Rangkai</span>
        </a>
        <a className="icon-button" href="/app/new" aria-label="Buat project baru"><Plus aria-hidden="true" /></a>
      </header>
      <main id="main-content" className="app-main">{children}</main>
    </div>
  );
}
