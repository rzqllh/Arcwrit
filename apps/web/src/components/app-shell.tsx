import { Braces, FolderKanban, LogOut, Plus, Settings } from "lucide-react";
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
          <Braces aria-hidden="true" /> Rangkai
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
          <button type="button" className="sidebar-action" disabled title="Tersedia pada fase berikutnya">
            <Settings aria-hidden="true" /> Pengaturan
          </button>
          <button type="button" className="sidebar-action" onClick={() => void signOut()}>
            <LogOut aria-hidden="true" /> Keluar
          </button>
        </div>
      </aside>
      <header className="mobile-app-header">
        <a className="wordmark app-wordmark" href="/app"><Braces aria-hidden="true" /> Rangkai</a>
        <a className="icon-button" href="/app/new" aria-label="Buat project baru"><Plus aria-hidden="true" /></a>
      </header>
      <main id="main-content" className="app-main">{children}</main>
    </div>
  );
}
