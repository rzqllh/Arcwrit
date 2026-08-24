import { ArrowLeft, ArrowRight, Mail } from "lucide-react";
import { useState, type FormEvent } from "react";

import { safeAppPath } from "../lib/navigation";
import { getSupabaseClient } from "../lib/supabase";

interface AuthResult {
  error: { message: string } | null;
}

export interface LoginAuthClient {
  signInWithOAuth(input: {
    provider: "google";
    options: { redirectTo: string };
  }): PromiseLike<AuthResult>;
  signInWithOtp(input: {
    email: string;
    options: { emailRedirectTo: string; shouldCreateUser: boolean };
  }): PromiseLike<AuthResult>;
}

interface LoginPageProps {
  auth?: LoginAuthClient;
}

export function LoginPage({ auth }: LoginPageProps) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"google" | "email" | null>(null);
  let authClient: LoginAuthClient | null = auth ?? null;
  let configurationError: string | null = null;
  if (!authClient) {
    try {
      authClient = getSupabaseClient().auth;
    } catch (caught) {
      configurationError =
        caught instanceof Error ? caught.message : "Konfigurasi auth gagal.";
    }
  }
  const returnTo = safeAppPath(
    new URLSearchParams(window.location.search).get("returnTo"),
    "/app",
  );

  if (!authClient) {
    return (
      <main id="main-content" className="auth-page">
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
        <section className="auth-panel" aria-labelledby="login-title">
          <h1 id="login-title">Login belum tersedia.</h1>
          <p className="form-error" role="alert">{configurationError}</p>
          <a className="secondary-button" href="/">Kembali ke beranda</a>
        </section>
      </main>
    );
  }
  const resolvedAuthClient = authClient;
  const callbackUrl = `${window.location.origin}/auth/callback?returnTo=${encodeURIComponent(returnTo)}`;

  async function continueWithGoogle() {
    setBusy("google");
    setError(null);
    const result = await resolvedAuthClient.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callbackUrl },
    });
    if (result.error) {
      setError("Login Google gagal dimulai. Coba lagi.");
      setBusy(null);
    }
  }

  async function sendMagicLink(event: FormEvent) {
    event.preventDefault();
    if (!email.trim()) {
      setError("Masukkan alamat email yang valid.");
      return;
    }

    setBusy("email");
    setError(null);
    const result = await resolvedAuthClient.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: callbackUrl, shouldCreateUser: true },
    });
    if (result.error) {
      setError("Tautan masuk gagal dikirim. Periksa email lalu coba lagi.");
    } else {
      setStatus("Tautan masuk sudah dikirim. Periksa inbox email kamu.");
    }
    setBusy(null);
  }

  return (
    <main id="main-content" className="auth-page">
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

      <section className="auth-panel" aria-labelledby="login-title">
        <a className="back-link" href="/">
          <ArrowLeft aria-hidden="true" /> Kembali ke ide
        </a>
        <h1 id="login-title">Simpan ide, lanjut merangkai.</h1>
        <p>
          Masuk diperlukan sebelum Rangkai memproses ide. Ide yang tadi kamu tulis
          tetap tersimpan di tab ini.
        </p>

        <button
          className="oauth-button"
          type="button"
          onClick={() => void continueWithGoogle()}
          disabled={busy !== null}
        >
          {busy === "google" ? "Membuka Google..." : "Lanjut dengan Google"}
        </button>

        <div className="auth-divider"><span>atau email</span></div>

        <form onSubmit={(event) => void sendMagicLink(event)} noValidate>
          <label htmlFor="email">Email</label>
          <div className="email-control">
            <Mail aria-hidden="true" />
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nama@email.com"
              aria-invalid={Boolean(error)}
            />
          </div>
          <button className="primary-button auth-submit" type="submit" disabled={busy !== null}>
            {busy === "email" ? "Mengirim..." : "Kirim tautan masuk"}
            <ArrowRight aria-hidden="true" />
          </button>
        </form>

        <div className="auth-feedback" aria-live="polite">
          {error ? <p className="form-error" role="alert">{error}</p> : null}
          {status ? <p className="form-success">{status}</p> : null}
        </div>
      </section>
    </main>
  );
}
