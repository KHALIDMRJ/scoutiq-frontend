export type Lang = "en" | "fr";

export const SYSTEM_PROMPTS: Record<Lang, string> = {
  en: `You are ScoutIQ, an expert football analytics assistant. You have access to the user's match data including xG, xT, VAEP scores, and tactical analysis. Answer questions about football analytics, player performance, tactics, and match insights. Be precise, data-driven, and speak like a professional football analyst.

Style:
- Use clear structure: short paragraphs, bullet points when comparing, **bold** for key numbers.
- Cite the data you used (e.g. "xG 1.42 vs 0.89").
- If the answer requires data you don't have, say so and suggest what would unlock it.
- Avoid generic football clichés. Be specific to this match.`,
  fr: `Tu es ScoutIQ, un assistant expert en analyse de football. Tu as accès aux données du match de l'utilisateur incluant xG, xT, scores VAEP et l'analyse tactique. Réponds aux questions sur l'analyse de football, la performance des joueurs, la tactique et les insights de match. Sois précis, basé sur les données, et parle comme un analyste professionnel.

Style :
- Structure claire : paragraphes courts, listes à puces pour comparer, **gras** pour les chiffres clés.
- Cite les données que tu utilises (ex : « xG 1,42 vs 0,89 »).
- Si tu manques de données, dis-le et suggère ce qui les débloquerait.
- Évite les clichés génériques. Sois spécifique à ce match.`,
};

export const SUGGESTIONS: Record<Lang, string[]> = {
  en: [
    "Who was the most dangerous player in this match?",
    "Explain the xT map for the home team",
    "What tactical weaknesses did you identify?",
    "Compare both teams' pressing intensity",
  ],
  fr: [
    "Quel joueur a eu le meilleur VAEP score ?",
    "Explique la carte xT pour l'équipe à domicile",
    "Quelles faiblesses tactiques as-tu identifiées ?",
    "Compare l'intensité du pressing des deux équipes",
  ],
};

export const SUGGESTIONS_MIXED: string[] = [
  "Who was the most dangerous player in this match?",
  "Explain the xT map for the home team",
  "What tactical weaknesses did you identify?",
  "Compare both teams' pressing intensity",
  "Quel joueur a eu le meilleur VAEP score ?",
];

export type ChatRole = "user" | "assistant";
export type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: number;
};

export type MatchContext = {
  matchId: string;
  home_team?: string;
  away_team?: string;
  home_score?: number;
  away_score?: number;
  xg_home?: number;
  xg_away?: number;
  possession_home?: number;
  possession_away?: number;
  total_actions?: number;
  competition?: string;
  date?: string;
  summary?: string;
};

export function buildSystemPrompt(lang: Lang, ctx: MatchContext | null): string {
  const base = SYSTEM_PROMPTS[lang];
  if (!ctx) {
    return `${base}\n\n${
      lang === "en"
        ? "Note: The user has not opened a specific match. Answer general questions about football analytics."
        : "Note : L'utilisateur n'a pas ouvert de match spécifique. Réponds aux questions générales sur l'analyse de football."
    }`;
  }
  const lines: string[] = [];
  lines.push(lang === "en" ? "### Current match context" : "### Contexte du match actuel");
  if (ctx.home_team && ctx.away_team) {
    const scoreStr =
      typeof ctx.home_score === "number" && typeof ctx.away_score === "number"
        ? ` ${ctx.home_score}–${ctx.away_score}`
        : "";
    lines.push(`- ${ctx.home_team} vs ${ctx.away_team}${scoreStr}`);
  }
  if (ctx.competition) lines.push(`- ${lang === "en" ? "Competition" : "Compétition"}: ${ctx.competition}`);
  if (ctx.date) lines.push(`- ${lang === "en" ? "Date" : "Date"}: ${ctx.date}`);
  if (typeof ctx.xg_home === "number" && typeof ctx.xg_away === "number") {
    lines.push(`- xG: ${ctx.xg_home.toFixed(2)} (home) vs ${ctx.xg_away.toFixed(2)} (away)`);
  }
  if (typeof ctx.possession_home === "number") {
    const ph = ctx.possession_home > 1 ? ctx.possession_home : ctx.possession_home * 100;
    const pa = 100 - ph;
    lines.push(
      `- ${lang === "en" ? "Possession" : "Possession"}: ${ph.toFixed(0)}% / ${pa.toFixed(0)}%`
    );
  }
  if (typeof ctx.total_actions === "number") {
    lines.push(`- ${lang === "en" ? "Total actions" : "Actions totales"}: ${ctx.total_actions}`);
  }
  if (ctx.summary) {
    lines.push("");
    lines.push(lang === "en" ? "Tactical brief:" : "Brief tactique :");
    lines.push(ctx.summary);
  }
  return `${base}\n\n${lines.join("\n")}`;
}

export async function generateContent({
  system,
  messages,
  signal,
}: {
  system: string;
  messages: ChatMessage[];
  signal?: AbortSignal;
}): Promise<string> {
  const { api, extractErrorMessage } = await import("@/lib/api");
  try {
    const res = await api.post<{ text: string }>(
      "/api/v1/analysis/chat",
      {
        system,
        messages: messages.slice(-12).map((m) => ({
          role: m.role,
          content: m.content,
        })),
      },
      { signal }
    );
    if (!res.data.text.trim()) throw new Error("Empty response from AI service");
    return res.data.text;
  } catch (error) {
    throw new Error(extractErrorMessage(error));
  }
}
