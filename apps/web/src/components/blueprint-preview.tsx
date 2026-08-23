import { Check, CircleDashed, GitBranch } from "lucide-react";

const branches = [
  {
    title: "Transaksi",
    features: ["Catat pesanan", "Hitung total", "Cetak ringkasan"],
  },
  {
    title: "Katalog",
    features: ["Kelola produk", "Atur harga", "Pantau stok"],
  },
];

export function BlueprintPreview() {
  return (
    <figure className="blueprint-preview" aria-labelledby="blueprint-caption">
      <figcaption id="blueprint-caption" className="blueprint-caption">
        <span>Contoh blueprint</span>
        <span className="preview-status">
          <CircleDashed aria-hidden="true" size={14} /> Sedang dirangkai
        </span>
      </figcaption>

      <div className="blueprint-product">
        <span className="node-type">Product</span>
        <strong>Kasir Kedai</strong>
        <p>Alur transaksi sederhana untuk pemilik warung.</p>
      </div>

      <ol className="blueprint-branches">
        {branches.map((branch) => (
          <li key={branch.title}>
            <div className="branch-heading">
              <GitBranch aria-hidden="true" size={16} />
              <span>
                <small>Module</small>
                <strong>{branch.title}</strong>
              </span>
            </div>
            <ul>
              {branch.features.map((feature) => (
                <li key={feature}>
                  <Check aria-hidden="true" size={14} /> {feature}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </figure>
  );
}
