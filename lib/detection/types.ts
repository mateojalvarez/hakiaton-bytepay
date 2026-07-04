import type { AlertSeverity } from "@/generated/prisma/enums";
import type { ParsedAccount } from "@/lib/xlsx/types";

export type FraudCategory =
  | "velocity_structuring"
  | "transaction_graph"
  | "device_telemetry"
  | "behavior_anomaly"
  | "risk_architecture";

export type DetectionSignal = {
  accountId: string;
  category: FraudCategory;
  rule: string;
  severity: AlertSeverity;
  weight: number;
  reason: string;
  evidence: Record<string, unknown>;
  detectedType?: string;
  suggestedActions?: string[];
};

export type CaseDraft = {
  account: ParsedAccount;
  riskScore: number;
  detectedTypes: string[];
  suggestedActions: string[];
  signals: DetectionSignal[];
};

export type DetectionOutput = {
  cases: CaseDraft[];
  signals: DetectionSignal[];
  accountScores: Map<string, number>;
};
