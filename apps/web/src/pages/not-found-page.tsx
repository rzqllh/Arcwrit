import { ArrowLeft } from "lucide-react";

export function NotFoundPage({ app = false }: { app?: boolean }) {
  return (
    <main id="main-content" className={app ? "workspace-state error-state" : "not-found-page"}>
      <span className="error-code">404</span>
      <h1>Halaman tidak ditemukan.</h1>
      <p>Alamatnya tidak tersedia atau sudah dipindahkan.</p>
      <a className="primary-button" href={app ? "/app" : "/"}>
        <ArrowLeft aria-hidden="true" /> {app ? "Kembali ke projects" : "Kembali ke beranda"}
      </a>
    </main>
  );
}
