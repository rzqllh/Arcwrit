import { LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";

import { navigate, safeAppPath } from "../lib/navigation";
import { getSupabaseClient } from "../lib/supabase";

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
    <main id="main-content" className="auth-page callback-page">
      <a className="wordmark auth-wordmark" href="/">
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
      <section className="auth-panel" aria-labelledby="callback-title">
        {error ? (
          <>
            <h1 id="callback-title">Login belum selesai.</h1>
            <p className="form-error" role="alert">{error}</p>
            <a className="primary-button" href="/login">Kembali ke halaman masuk</a>
          </>
        ) : (
          <>
            <LoaderCircle className="spin" aria-hidden="true" />
            <h1 id="callback-title">Menyiapkan workspace kamu.</h1>
            <p aria-live="polite">Memverifikasi sesi dengan aman...</p>
          </>
        )}
      </section>
    </main>
  );
}
