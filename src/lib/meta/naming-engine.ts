export interface NamingContext {
  date?: string;
  campaignObjective?: string;
  creativeName?: string;
  variant?: string | number;
  [key: string]: string | number | undefined;
}

export function resolveNamingPattern(pattern: string, context: NamingContext): string {
  if (!pattern) return "";

  // Set default values for tokens if missing
  const dateStr = context.date || new Date().toISOString().split("T")[0];
  const objectiveStr = context.campaignObjective || "CONVERSIONS";
  const creativeStr = context.creativeName || "CREATIVE";
  const variantStr = context.variant !== undefined ? String(context.variant) : "V1";

  // Replacement map
  const replacements: Record<string, string> = {
    date: dateStr,
    campaignObjective: objectiveStr,
    creativeName: creativeStr,
    variant: variantStr,
  };

  let resolved = pattern;

  // Replace each token `{tokenName}`
  for (const [key, value] of Object.entries(replacements)) {
    const regex = new RegExp(`\\{${key}\\}`, "g");
    resolved = resolved.replace(regex, value);
  }

  // Fallback cleanup: replace any other token placeholders with empty string
  resolved = resolved.replace(/\{[a-zA-Z0-9_]+\}/g, "");

  // Remove redundant underscores or spaces and clean leading/trailing signs
  resolved = resolved
    .replace(/__+/g, "_")
    .replace(/--+/g, "-")
    .replace(/^_+|_+$/g, "")
    .replace(/^-+|-+$/g, "")
    .trim();

  return resolved;
}
