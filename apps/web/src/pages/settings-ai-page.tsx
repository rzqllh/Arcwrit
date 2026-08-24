import { useEffect, useRef, useState } from "react";
import {
  CredentialMetadata,
  SettingsApi,
  UsageSummary,
} from "../lib/settings-api";

interface SettingsAiPageProps {
  api: SettingsApi;
}

export function SettingsAiPage({ api }: SettingsAiPageProps) {
  const [usage, setUsage] = useState<UsageSummary | null>(null);
  const [credentials, setCredentials] = useState<CredentialMetadata[]>([]);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [loading, setLoading] = useState(true);
  const [validating, setValidating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const apiRef = useRef(api);
  apiRef.current = api;

  useEffect(() => {
    let mounted = true;
    async function loadData() {
      try {
        setLoading(true);
        setError(null);
        const [u, c] = await Promise.all([
          apiRef.current.getUsage(),
          apiRef.current.getAiCredentials(),
        ]);
        if (mounted) {
          setUsage(u);
          setCredentials(c);
        }
      } catch (err) {
        if (mounted) {
          setError(
            err instanceof Error ? err.message : "Gagal memuat pengaturan.",
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadData();
    return () => {
      mounted = false;
    };
  }, []);

  const handleValidate = async () => {
    if (!apiKeyInput.trim()) {
      setError("Masukkan kunci API Gemini terlebih dahulu.");
      return;
    }
    try {
      setValidating(true);
      setError(null);
      setSuccessMessage(null);
      const valid = await api.validateGeminiKey(apiKeyInput.trim());
      if (valid) {
        setSuccessMessage("✓ Kunci API valid dan siap digunakan!");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Validasi kunci API gagal. Periksa kembali kunci Anda.",
      );
    } finally {
      setValidating(false);
    }
  };

  const handleSave = async () => {
    if (!apiKeyInput.trim()) {
      setError("Masukkan kunci API Gemini terlebih dahulu.");
      return;
    }
    try {
      setSaving(true);
      setError(null);
      setSuccessMessage(null);
      const saved = await api.saveGeminiKey(apiKeyInput.trim());
      setCredentials([saved]);
      setApiKeyInput("");
      setSuccessMessage("✓ Kunci API Gemini berhasil dienkripsi dan disimpan.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan kunci API.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      setSaving(true);
      setError(null);
      setSuccessMessage(null);
      await api.deleteGeminiKey();
      setCredentials([]);
      setSuccessMessage("Kunci API telah dihapus dari sistem.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menghapus kunci API.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <main id="main-content" className="p-8 max-w-4xl mx-auto space-y-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-zinc-800 rounded w-1/3"></div>
          <div className="h-4 bg-zinc-800 rounded w-1/2"></div>
          <div className="h-48 bg-zinc-800 rounded"></div>
        </div>
      </main>
    );
  }

  const geminiCred = credentials.find((c) => c.provider === "gemini");
  const usedCount = usage?.lifetimeBasicPacksUsed ?? 0;
  const limitCount = usage?.hostedPackLimit ?? 5;
  const remainingCount = usage?.lifetimeBasicPacksRemaining ?? 5;
  const usagePercent = Math.min(100, Math.round((usedCount / limitCount) * 100));

  return (
    <main id="main-content" className="p-6 max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="pb-6 border-b border-zinc-800">
        <h1 className="text-2xl font-bold text-zinc-100">
          Pengaturan AI & Kuota Penggunaan
        </h1>
        <p className="text-sm text-zinc-400 mt-1">
          Pantau kuota Build Pack gratis akun Anda dan kelola kunci API AI mandiri (Bring Your Own Key).
        </p>
      </div>

      {/* Notifications */}
      {error && (
        <div className="p-4 bg-red-950/40 border border-red-800/60 rounded-xl text-sm text-red-200" role="alert">
          <strong>Terjadi Gangguan: </strong>
          <span>{error}</span>
        </div>
      )}

      {successMessage && (
        <div className="p-4 bg-emerald-950/40 border border-emerald-800/60 rounded-xl text-sm text-emerald-300" role="status">
          <span>{successMessage}</span>
        </div>
      )}

      {/* Card 1: Usage Ledger */}
      <section className="p-6 bg-zinc-900 border border-zinc-800 rounded-xl space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Paket Saat Ini
            </span>
            <h2 className="text-xl font-bold text-zinc-100 mt-0.5">
              Rangkai Basic (Lifetime)
            </h2>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
            {remainingCount > 0 ? "Aktif" : "Kuota Habis"}
          </span>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-medium">
            <span className="text-zinc-300">
              {usedCount} dari {limitCount} Build Pack gratis terpakai
            </span>
            <span className="text-emerald-400 font-mono">
              Sisa {remainingCount} Kuota
            </span>
          </div>

          <div className="w-full bg-zinc-950 rounded-full h-2.5 overflow-hidden border border-zinc-800">
            <div
              className={`h-full rounded-full transition-all ${
                usagePercent >= 100
                  ? "bg-red-500"
                  : usagePercent >= 80
                  ? "bg-amber-500"
                  : "bg-emerald-500"
              }`}
              style={{ width: `${usagePercent}%` }}
            ></div>
          </div>
        </div>

        <p className="text-xs text-zinc-400 leading-relaxed">
          Setiap akun Basic mendapatkan 5 lifetime hosted Build Pack. Anda dapat menggunakan BYOK di bawah ini untuk terus merangkai software tanpa batas tanpa memotong kuota ini.
        </p>
      </section>

      {/* Card 2: BYOK Gemini Key */}
      <section className="p-6 bg-zinc-900 border border-zinc-800 rounded-xl space-y-5">
        <div>
          <h2 className="text-lg font-bold text-zinc-100">
            Bring Your Own Key (BYOK) — Google Gemini
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Gunakan API key Google Gemini pribadi Anda untuk menjalankan generasi spesifikasi secara mandiri.
          </p>
        </div>

        {geminiCred ? (
          <div className="p-4 bg-zinc-950 border border-zinc-800 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-zinc-200">
                  Google Gemini Key
                </span>
                <span className="px-2 py-0.5 rounded text-[11px] font-semibold uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  Terpasang & Terenkripsi
                </span>
              </div>
              <p className="text-xs font-mono text-zinc-400">
                •••• •••• •••• {geminiCred.lastFour}
              </p>
              <p className="text-[11px] text-zinc-500">
                Divalidasi pada: {new Date(geminiCred.validatedAt).toLocaleString("id-ID")}
              </p>
            </div>

            <button
              type="button"
              onClick={handleDelete}
              disabled={saving}
              className="px-3 py-1.5 bg-red-950/40 hover:bg-red-900/60 border border-red-800/60 text-red-300 text-xs font-medium rounded-lg transition-colors self-start sm:self-auto"
            >
              Hapus Kunci
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="gemini-key-input" className="block text-xs font-semibold text-zinc-300">
                Masukkan API Key Gemini Anda
              </label>
              <div className="relative">
                <input
                  id="gemini-key-input"
                  type={showKey ? "text" : "password"}
                  placeholder="AIzaSy..."
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  className="w-full px-4 py-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-emerald-500 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowKey(!showKey)}
                  className="absolute right-3 top-2.5 text-xs text-zinc-500 hover:text-zinc-300 font-sans"
                >
                  {showKey ? "Sembunyikan" : "Tampilkan"}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleValidate}
                disabled={validating || !apiKeyInput.trim()}
                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold rounded-lg transition-colors disabled:opacity-50"
              >
                {validating ? "Menguji..." : "Uji Koneksi"}
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving || !apiKeyInput.trim()}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-zinc-950 text-xs font-bold rounded-lg transition-colors disabled:opacity-50"
              >
                {saving ? "Menyimpan..." : "Simpan Kunci Terenkripsi"}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Card 3: Security & Privacy Disclosure */}
      <section className="p-5 bg-zinc-950/80 border border-zinc-800/80 rounded-xl space-y-2 text-xs text-zinc-400">
        <h3 className="font-semibold text-zinc-300">
          🔒 Standar Keamanan & Privasi Kredensial
        </h3>
        <p className="leading-relaxed">
          Kunci API Anda dienkripsi secara aman di sisi server menggunakan algoritma <strong>AES-256-GCM</strong> (Web Crypto API) dengan binding data terotentikasi (AAD). Kunci Anda tidak pernah disimpan dalam format teks biasa (plaintext), tidak pernah dikembalikan ke browser, dan tidak pernah dicatat dalam log sistem.
        </p>
      </section>
    </main>
  );
}
