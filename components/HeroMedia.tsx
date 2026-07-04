import Image from "next/image";

type HeroMediaProps = {
  caption?: string;
};

export function HeroMedia({
  caption = "Panel de riesgo en el puesto del Oficial de Cumplimiento"
}: HeroMediaProps) {
  return (
    <div className="hero-media">
      <Image
        alt=""
        className="hero-photo"
        height={510}
        priority
        src="/hero-analyst.jpg"
        width={900}
      />
      <div className="hero-caption">{caption}</div>
    </div>
  );
}
