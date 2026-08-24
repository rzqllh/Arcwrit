import { useEffect, useRef, useState } from "react";
import { isAdminEmail } from "@rangkai/shared";
import { ShieldCheck } from "lucide-react";
import {
  BillingApi,
  BillingSummary,
  CheckoutResult,
} from "../lib/billing-api";

interface BillingPageProps {
  api: BillingApi;
}

export function BillingPage({ api }: BillingPageProps) {
  const [summary, setSummary] = useState<BillingSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkingOut, setCheckingOut] = useState<string | null>(null);
  const [checkoutResult, setCheckoutResult] = useState<CheckoutResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const apiRef = useRef(api);
  apiRef.current = api;

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        setLoading(true);
        setError(null);
        const s = await apiRef.current.getStatus();
        if (mounted) setSummary(s);
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : "Gagal memuat status langganan.");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const handleCheckout = async (productId: "pro_30" | "pro_90") => {
    try {
      setCheckingOut(productId);
      setError(null);
      const res = await api.createCheckout(productId);
      setCheckoutResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat transaksi checkout.");
    } finally {
      setCheckingOut(null);
    }
  };

  if (loading) {
    return (
      <main id="main-content" className="p-8 max-w-5xl mx-auto space-y-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-zinc-800 rounded w-1/3"></div>
          <div className="h-4 bg-zinc-800 rounded w-1/2"></div>
          <div className="h-64 bg-zinc-800 rounded"></div>
        </div>
      </main>
    );
  }

  const isAdmin = summary?.isAdmin || isAdminEmail(summary?.userId);
  const isPro = isAdmin || (summary?.isPro ?? false);
  const daysRemaining = summary?.daysRemaining ?? 0;
  const activeEntitlement = summary?.activeEntitlement;

  return (
    <main id="main-content" className="p-6 max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div className="pb-6 border-b border-zinc-800">
        <h1 className="text-2xl font-bold text-zinc-100 flex items-center gap-2">
          {isAdmin && <ShieldCheck className="w-6 h-6 text-emerald-400" aria-hidden="true" />}
          {isAdmin ? "Status Akses Developer & Admin" : "Paket & Langganan Rangkai Pro"}
        </h1>
        <p className="text-sm text-zinc-400 mt-1">
          {isAdmin
            ? "Akun Developer / Owner memiliki hak istimewa dengan akses tak terbatas ke seluruh fitur Rangkai Pro."
            : "Buka kapasitas penuh perencanaan software: 30 Build Pack hosted/bulan, analisis dampak AI, dan riwayat versi tanpa batas."}
        </p>
      </div>

      {/* Notifications */}
      {error && (
        <div className="p-4 bg-red-950/40 border border-red-800/60 rounded-xl text-sm text-red-200" role="alert">
          <strong>Terjadi Gangguan: </strong>
          <span>{error}</span>
        </div>
      )}

      {/* Current Plan Status */}
      <section className="p-6 bg-zinc-900 border border-zinc-800 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Status Paket Saat Ini
          </span>
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-zinc-100">
              {isAdmin
                ? "Rangkai Owner / Admin"
                : isPro
                ? "Rangkai Pro (Aktif)"
                : "Rangkai Basic (Gratis)"}
            </h2>
            <span
              className={`px-3 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                isAdmin
                  ? "bg-purple-500/10 text-purple-400 border border-purple-500/30"
                  : isPro
                  ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                  : "bg-zinc-800 text-zinc-400 border border-zinc-700"
              }`}
            >
              {isAdmin ? "Admin Access" : isPro ? "Pro Member" : "Basic Tier"}
            </span>
          </div>
          <p className="text-xs text-zinc-400">
            {isAdmin
              ? "Hak akses administrator aktif. Seluruh fitur Pro, riwayat revisi, diff, dan generator Build Pack terbuka penuh tanpa batasan kuota."
              : isPro && activeEntitlement
              ? `Masa aktif Pro tersisa ${daysRemaining} hari (hingga ${new Date(
                  activeEntitlement.endsAt,
                ).toLocaleDateString("id-ID", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}).`
              : "Akun Anda saat ini memiliki 5 lifetime hosted Build Pack dan maksimal 3 project aktif."}
          </p>
        </div>

        {isPro && (
          <div className="px-4 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-center">
            <span className="text-[11px] text-zinc-500 uppercase font-semibold">Kuota Hosted Pack</span>
            <p className="text-lg font-mono font-bold text-emerald-400">
              {isAdmin ? "Unlimited" : `${activeEntitlement?.hostedPackLimit ?? 30} Pack`}
            </p>
          </div>
        )}
      </section>

      {/* Checkout Modal / Action Panel */}
      {checkoutResult && (
        <section className="p-6 bg-emerald-950/30 border border-emerald-800/60 rounded-xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-emerald-300">
              ✓ Tagihan Checkout Dibuat
            </h3>
            <span className="text-xs font-mono text-zinc-400">
              Order ID: {checkoutResult.orderId}
            </span>
          </div>
          <p className="text-xs text-zinc-300 leading-relaxed">
            Total Tagihan:{" "}
            <strong className="text-emerald-400 font-mono text-sm">
              Rp {checkoutResult.amountIdr.toLocaleString("id-ID")}
            </strong>
            . Klik tombol di bawah untuk membuka gateway pembayaran Midtrans (QRIS / Bank Transfer / E-Wallet).
          </p>
          <div className="flex items-center gap-3">
            <a
              href={checkoutResult.redirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs rounded-lg transition-colors inline-block"
            >
              Buka Pembayaran Midtrans →
            </a>
            <button
              type="button"
              onClick={() => setCheckoutResult(null)}
              className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-medium rounded-lg"
            >
              Tutup
            </button>
          </div>
        </section>
      )}

      {/* Pricing Cards (Only shown if NOT admin) */}
      {!isAdmin && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-zinc-100">
            {isPro ? "Perpanjang Masa Aktif Pro" : "Pilihan Paket Upgrade"}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Pro 30 Hari */}
          <div className="p-6 bg-zinc-900 border border-zinc-800 rounded-xl space-y-6 flex flex-col justify-between">
            <div className="space-y-4">
              <div>
                <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                  Paket Bulanan
                </span>
                <h3 className="text-xl font-bold text-zinc-100 mt-1">
                  Rangkai Pro — 30 Hari
                </h3>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-3xl font-bold font-mono text-zinc-100">
                    Rp 149.000
                  </span>
                  <span className="text-xs text-zinc-500">/ 30 hari</span>
                </div>
              </div>

              <ul className="space-y-2 text-xs text-zinc-300 border-t border-zinc-800 pt-4">
                <li className="flex items-center gap-2">✓ <strong>30 Hosted Build Packs</strong> per bulan</li>
                <li className="flex items-center gap-2">✓ Mode Planning: <strong>Deep Grill & Quick</strong></li>
                <li className="flex items-center gap-2">✓ Engineering Style: <strong>Rigorous & Lean</strong></li>
                <li className="flex items-center gap-2">✓ AI Impact Proposal & Analisis Perubahan</li>
                <li className="flex items-center gap-2">✓ Riwayat Versi, Diff & Restore</li>
                <li className="flex items-center gap-2">✓ Project Aktif Tanpa Batas</li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => handleCheckout("pro_30")}
              disabled={checkingOut !== null}
              className="w-full py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs font-bold rounded-lg transition-colors disabled:opacity-50"
            >
              {checkingOut === "pro_30" ? "Memproses..." : isPro ? "Perpanjang 30 Hari" : "Pilih Pro 30 Hari"}
            </button>
          </div>

          {/* Pro 90 Hari */}
          <div className="p-6 bg-zinc-900 border border-emerald-500/50 rounded-xl space-y-6 flex flex-col justify-between relative shadow-lg shadow-emerald-950/20">
            <span className="absolute -top-3 right-4 px-3 py-0.5 bg-emerald-500 text-zinc-950 text-[10px] font-extrabold uppercase tracking-wider rounded-full">
              Hemat Rp 48.000
            </span>

            <div className="space-y-4">
              <div>
                <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                  Paket Kuartalan (Terpopuler)
                </span>
                <h3 className="text-xl font-bold text-zinc-100 mt-1">
                  Rangkai Pro — 90 Hari
                </h3>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-3xl font-bold font-mono text-zinc-100">
                    Rp 399.000
                  </span>
                  <span className="text-xs text-zinc-500">/ 90 hari</span>
                </div>
              </div>

              <ul className="space-y-2 text-xs text-zinc-300 border-t border-zinc-800 pt-4">
                <li className="flex items-center gap-2">✓ <strong>90 Hosted Build Packs</strong> (3x30 per slice)</li>
                <li className="flex items-center gap-2">✓ Semua fitur Pro tanpa batasan</li>
                <li className="flex items-center gap-2">✓ Prioritas model capability routing</li>
                <li className="flex items-center gap-2">✓ Akses penuh seluruh launch adapters</li>
                <li className="flex items-center gap-2">✓ Tidak ada auto-debit (manual renew)</li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => handleCheckout("pro_90")}
              disabled={checkingOut !== null}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-zinc-950 text-xs font-bold rounded-lg transition-colors disabled:opacity-50"
            >
              {checkingOut === "pro_90" ? "Memproses..." : isPro ? "Perpanjang 90 Hari" : "Pilih Pro 90 Hari (Terhemat)"}
            </button>
          </div>
        </div>
      </section>
      )}

      {/* Payment History */}
      <section className="p-6 bg-zinc-900 border border-zinc-800 rounded-xl space-y-4">
        <h2 className="text-base font-bold text-zinc-100">
          Riwayat Pembayaran & Transaksi
        </h2>

        {summary && summary.payments.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-zinc-500 border-b border-zinc-800">
                <tr>
                  <th className="pb-3 font-semibold">Order ID</th>
                  <th className="pb-3 font-semibold">Paket</th>
                  <th className="pb-3 font-semibold">Nominal</th>
                  <th className="pb-3 font-semibold">Status</th>
                  <th className="pb-3 font-semibold">Tanggal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-850 text-zinc-300">
                {summary.payments.map((p) => (
                  <tr key={p.id} className="hover:bg-zinc-850/50">
                    <td className="py-3 font-mono text-zinc-400">{p.merchantOrderId}</td>
                    <td className="py-3">{p.productId === "pro_90" ? "Pro 90 Hari" : "Pro 30 Hari"}</td>
                    <td className="py-3 font-mono">Rp {p.amountIdr.toLocaleString("id-ID")}</td>
                    <td className="py-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          p.status === "settled"
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                            : p.status === "pending"
                            ? "bg-amber-500/10 text-amber-400 border border-amber-500/30"
                            : "bg-red-500/10 text-red-400 border border-red-500/30"
                        }`}
                      >
                        {p.status === "settled" ? "Lunas" : p.status === "pending" ? "Menunggu" : "Gagal"}
                      </span>
                    </td>
                    <td className="py-3 text-zinc-500">
                      {new Date(p.createdAt).toLocaleString("id-ID")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-zinc-500 italic py-2">
            Belum ada riwayat transaksi pembayaran.
          </p>
        )}
      </section>

      {/* Security & Commercial Disclosure */}
      <section className="p-5 bg-zinc-950/80 border border-zinc-800/80 rounded-xl space-y-2 text-xs text-zinc-400">
        <h3 className="font-semibold text-zinc-300">
          🔒 Keamanan Pembayaran & Kebijakan Transaksi
        </h3>
        <p className="leading-relaxed">
          Pembayaran diproses melalui gateway resmi Midtrans berlisensi Bank Indonesia (mendukung QRIS, GoPay, ShopeePay, dan Transfer Bank Virtual Account). Akses Pro berlaku dengan sistem fixed-term tanpa perpanjangan otomatis (tidak ada potongan saldo diam-diam).
        </p>
      </section>
    </main>
  );
}
