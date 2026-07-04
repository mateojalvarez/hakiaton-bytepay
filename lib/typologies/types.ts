import { z } from "zod";
import type { FraudCategory } from "@/lib/detection/types";

export const FRAUD_CATEGORIES = [
  "velocity_structuring",
  "transaction_graph",
  "device_telemetry",
  "behavior_anomaly",
  "risk_architecture"
] as const satisfies readonly FraudCategory[];

export const fraudCategorySchema = z.enum(FRAUD_CATEGORIES);

export const detectionHintsSchema = z.object({
  conditions: z.array(z.string()).min(1),
  suggestedWeight: z.number().int().min(1).max(100),
  suggestedActions: z.array(z.string()).default([])
});

export const typologyProposalSchema = z.object({
  name: z.string().min(3),
  slug: z.string().regex(/^[a-z][a-z0-9_]*$/),
  description: z.string().min(10),
  pillar: fraudCategorySchema,
  pillarLabel: z.string().min(3),
  rationale: z.string().min(10),
  detectionHints: detectionHintsSchema,
  similarTo: z.string().optional(),
  sourcePrompt: z.string().min(20).optional()
});

export type TypologyProposal = z.infer<typeof typologyProposalSchema>;

export const generateRequestSchema = z.object({
  prompt: z.string().min(20, "El prompt debe tener al menos 20 caracteres.")
});

export const typologyStatusSchema = z.enum(["PENDING_APPROVAL", "APPROVED", "REJECTED"]);

export type CustomTypologyView = {
  id: string;
  slug: string;
  name: string;
  description: string;
  pillar: string;
  pillarLabel: string;
  status: "PENDING_APPROVAL" | "APPROVED" | "REJECTED";
  createdAt: string;
};
