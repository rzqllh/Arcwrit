import { ArrowRight, Check, ShieldCheck, Sparkles } from "lucide-react";
import { useState } from "react";

export function LandingPricingPreview() {
  const [billingPeriod, setBillingPeriod] = useState<"30" | "90">("30");

  return (
    <section id="pricing" className="pricing-preview-section" aria-labelledby="pricing-title">
      <div className="pricing-container">
        {/* Header */}
        <div className="section-head-center">
          <div className="section-eyebrow">
            <Sparkles size={13} aria-hidden="true" />
            <span>Biaya Transparan & Adil</span>
          </div>
          <h2 id="pricing-title" className="section-headline">
            Mulai gratis. Upgrade kalau mau lebih dalam.
          </h2>
          <p className="section-subtext">
            Hasil interview tidak pernah dikunci di balik paywall. Versi gratis menghasilkan Build Pack yang lengkap dan bisa langsung dipakai.
          </p>
        </div>

        {/* Pricing Cards Grid */}
        <div className="pricing-cards-grid">
          {/* Basic Plan */}
          <div className="pricing-card basic-card">
            <div className="card-top">
              <span className="plan-name">Basic</span>
              <div className="plan-price">
                <span className="price-val">Rp 0</span>
                <span className="price-period">Gratis selamanya</span>
              </div>
              <p className="plan-desc">
                Untuk kamu yang mau coba serius—bukan cuma lihat-lihat. Lima Build Pack gratis sudah cukup untuk validasi ide pertama.
              </p>
            </div>

            <ul className="plan-features">
              <li>
                <Check size={16} className="feat-check" aria-hidden="true" />
                <span><strong>5 Hosted Build Packs</strong> (sekali per akun)</span>
              </li>
              <li>
                <Check size={16} className="feat-check" aria-hidden="true" />
                <span><strong>Unlimited BYOK</strong> (Kunci Gemini milikmu sendiri)</span>
              </li>
              <li>
                <Check size={16} className="feat-check" aria-hidden="true" />
                <span><strong>3 Project Aktif</strong> tersimpan di cloud</span>
              </li>
              <li>
                <Check size={16} className="feat-check" aria-hidden="true" />
                <span>Planning Standard & Balanced engineering</span>
              </li>
              <li>
                <Check size={16} className="feat-check" aria-hidden="true" />
                <span>Export lengkap: Markdown, ZIP, dan 3 Agent Adapters</span>
              </li>
            </ul>

            <div className="card-action">
              <a href="/login?returnTo=%2Fapp%2Fnew" className="secondary-button plan-cta">
                Mulai Gratis Sekarang
              </a>
            </div>
          </div>

          {/* Pro Plan */}
          <div className="pricing-card pro-card">
            <div className="pro-highlight-badge">
              <Sparkles size={13} aria-hidden="true" /> Rekomendasi untuk Builder Aktif
            </div>

            <div className="card-top">
              <span className="plan-name pro-name">Pro</span>
              <div className="period-toggle" role="group" aria-label="Pilih durasi akses">
                <button
                  type="button"
                  className={`toggle-option ${billingPeriod === "30" ? "is-active" : ""}`}
                  onClick={() => setBillingPeriod("30")}
                >
                  30 Hari
                </button>
                <button
                  type="button"
                  className={`toggle-option ${billingPeriod === "90" ? "is-active" : ""}`}
                  onClick={() => setBillingPeriod("90")}
                >
                  90 Hari <span className="save-tag">Hemat ~11%</span>
                </button>
              </div>

              <div className="plan-price">
                <span className="price-val">
                  {billingPeriod === "30" ? "Rp 149.000" : "Rp 399.000"}
                </span>
                <span className="price-period">
                  {billingPeriod === "30" ? "untuk 30 hari akses" : "untuk 90 hari akses"}
                </span>
              </div>
              <p className="plan-desc">
                Untuk yang sudah tahu produknya dan butuh perencanaan lebih detail: revisi cerdas, riwayat versi, dan gaya engineering yang bisa diatur.
              </p>
            </div>

            <ul className="plan-features">
              <li>
                <Check size={16} className="feat-check pro-check" aria-hidden="true" />
                <span>
                  {billingPeriod === "30" ? (
                    <><strong>30 Hosted Build Packs</strong> per 30 hari</>
                  ) : (
                    <><strong>3 × 30 Hosted Build Packs</strong> (3 periode 30-hari berturut-turut)</>
                  )}
                </span>
              </li>
              <li>
                <Check size={16} className="feat-check pro-check" aria-hidden="true" />
                <span><strong>Deep Grill Interview</strong> & Quick Planning mode</span>
              </li>
              <li>
                <Check size={16} className="feat-check pro-check" aria-hidden="true" />
                <span><strong>AI Impact Proposal</strong> & Structured Blueprint Diffs</span>
              </li>
              <li>
                <Check size={16} className="feat-check pro-check" aria-hidden="true" />
                <span><strong>Full Version History</strong> (bandingkan & kembalikan revisi)</span>
              </li>
              <li>
                <Check size={16} className="feat-check pro-check" aria-hidden="true" />
                <span>Lean, Balanced, dan Rigorous engineering styles</span>
              </li>
              <li>
                <Check size={16} className="feat-check pro-check" aria-hidden="true" />
                <span>Project tanpa batas (fair-use policy)</span>
              </li>
            </ul>

            <div className="card-action">
              <a href="/login?returnTo=%2Fapp%2Fbilling" className="primary-button plan-cta pro-cta">
                Beli Akses Pro <ArrowRight size={16} aria-hidden="true" />
              </a>
              <span className="manual-renewal-note">
                <ShieldCheck size={13} aria-hidden="true" /> Pembayaran satu kali via QRIS/VA (tanpa auto-debet tersembunyi).
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
