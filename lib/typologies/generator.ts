import Anthropic from "@anthropic-ai/sdk";
import { getPillarLabel } from "./catalog";
import { buildTypologySystemPrompt, buildTypologyUserPrompt } from "./prompt";
import { typologyProposalSchema, type TypologyProposal } from "./types";

const MODEL = "claude-sonnet-4-20250514";

function extractJson(text: string): unknown {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenced?.[1]?.trim() ?? trimmed;
  return JSON.parse(candidate);
}

export async function generateTypologyFromPrompt(prompt: string): Promise<TypologyProposal> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY no está configurada. Agregala en .env para generar tipologías.");
  }

  const client = new Anthropic({ apiKey });
  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 1200,
    system: buildTypologySystemPrompt(),
    messages: [{ role: "user", content: buildTypologyUserPrompt(prompt) }]
  });

  const textBlock = response.content.find((block) => block.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("La respuesta del modelo no contiene texto.");
  }

  const parsed = extractJson(textBlock.text);
  const proposal = typologyProposalSchema.parse(parsed);

  return {
    ...proposal,
    pillarLabel: proposal.pillarLabel || getPillarLabel(proposal.pillar),
    sourcePrompt: prompt.trim()
  };
}
