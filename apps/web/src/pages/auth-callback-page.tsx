import { CircleAlert, LoaderCircle, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";

import { navigate, safeAppPath } from "../lib/navigation";
import { getSupabaseClient } from "../lib/supabase";
import "./auth-callback-page.css";

interface CallbackAuthClient {
  exchangeCodeForSession(code: string): PromiseLike<{
    error: { message: string } | null;
  }>;
}

interface AuthCallbackPageProps {
  auth?: CallbackAuthClient;
}

export function AuthCallbackPage({ auth }: AuthCallbackPageProps) {
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const parameters = new URLSearchParams(window.location.search);
    const code = parameters.get("code");
    const returnTo = safeAppPath(parameters.get("returnTo"), "/app/new");
    if (!code) {
      setError("Kode login tidak ditemukan. Mulai kembali dari halaman masuk.");
      return;
    }

    try {
      const authClient = auth ?? getSupabaseClient().auth;
      void authClient.exchangeCodeForSession(code).then((result) => {
        if (result.error) {
          setError("Sesi tidak dapat diselesaikan. Coba masuk kembali.");
          return;
        }
        navigate(returnTo, true);
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Konfigurasi auth gagal.");
    }
  }, [auth]);

  return (
    <main id="main-content" className="auth-page callback-page callback-revamp">
      <div className="callback-grid" aria-hidden="true" />
      <div className="callback-glow callback-glow-primary" aria-hidden="true" />
      <div className="callback-glow callback-glow-secondary" aria-hidden="true" />

      <a className="wordmark auth-wordmark callback-wordmark" href="/">
        <span className="callback-logo-shell" aria-hidden="true">
          <img
            src="/favicon.png"
            alt=""
            width="28"
            height="28"
            className="brand-logo-img"
          />
        </span>
        <span className="brand-title">Rangkai</span>
      </a>

      <section className="callback-card" aria-labelledby="callback-title">
        {error ? (
          <div className="callback-state callback-error-state">
            <div className="callback-icon-shell callback-icon-error" aria-hidden="true">
              <CircleAlert />
            </div>

            <div className="callback-copy">
              <p className="callback-kicker">Autentikasi terhenti</p>
              <h1 id="callback-title">Login belum selesai.</h1>
              <p className="callback-description form-error" role="alert">{error}</p>
            </div>

            <a className="primary-button callback-action" href="/login">
              Kembali ke halaman masuk
            </a>
          </div>
        ) : (
          <div className="callback-state">
            <div className="callback-icon-shell" aria-hidden="true">
              <LoaderCircle className="spin callback-spinner" />
            </div>

            <div className="callback-copy">
              <div className="callback-secure-label">
                <ShieldCheck aria-hidden="true" />
                <span>Koneksi aman</span>
              </div>
              <h1 id="callback-title">Menyiapkan workspace kamu.</h1>
              <p className="callback-description" aria-live="polite">
                Memverifikasi sesi dan menghubungkan akun ke Rangkai.
              </p>
            </div>

            <div className="callback-progress" aria-hidden="true">
              <span className="callback-progress-bar" />
            </div>

            <p className="callback-footnote">Biasanya selesai dalam beberapa detik.</p>
          </div>
        )}
      </section>

      <p className="callback-security-note">
        Rangkai tidak pernah meminta password Google kamu.
      </p>
    </main>
  );
}
