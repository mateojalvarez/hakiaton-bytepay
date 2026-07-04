import Image from "next/image";

export function BrandRow() {
  return (
    <div className="brand-row">
      <Image
        alt="Bytepay"
        className="brand-logo"
        height={485}
        priority
        src="/bytepay-logo.png"
        width={643}
      />
      <div className="brand-tag">Radar Antifraude</div>
    </div>
  );
}
