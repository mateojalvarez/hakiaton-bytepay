export const SMVM = 372_400;
export const DDS_MENSUAL = 12 * SMVM;

export type EbrSegment = "DDS" | "DDS_TO_DDM";

export type EbrClassification = {
  segment: EbrSegment;
  needsReprofile: boolean;
};

export function classifyEbr(montoIngresado30d: number): EbrClassification {
  const needsReprofile = montoIngresado30d >= DDS_MENSUAL;
  return {
    segment: needsReprofile ? "DDS_TO_DDM" : "DDS",
    needsReprofile
  };
}

export function ebrSegmentLabel(segment: EbrSegment): string {
  return segment === "DDS_TO_DDM" ? "DDS→DDM" : "DDS";
}
