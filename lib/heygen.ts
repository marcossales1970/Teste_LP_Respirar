const defaultBaseUrl = "https://api.heygen.com";

export type HeyGenConfig = {
  apiKey: string;
  avatarId: string;
  voiceId: string;
  templateId: string;
  apiUrl: string;
};

export function getHeyGenConfig(): HeyGenConfig {
  const apiKey = process.env.HEYGEN_API_KEY ?? "";
  const avatarId = process.env.HEYGEN_DEFAULT_AVATAR_ID ?? "";
  const voiceId = process.env.HEYGEN_DEFAULT_VOICE_ID ?? "";
  const templateId = process.env.HEYGEN_DEFAULT_TEMPLATE_ID ?? "";
  const apiUrl = process.env.HEYGEN_API_URL ?? defaultBaseUrl;

  return { apiKey, avatarId, voiceId, templateId, apiUrl };
}

export function missingHeyGenConfig(config = getHeyGenConfig()): string[] {
  return [
    ["HEYGEN_API_KEY", config.apiKey],
    ["HEYGEN_DEFAULT_AVATAR_ID", config.avatarId],
    ["HEYGEN_DEFAULT_VOICE_ID", config.voiceId],
    ["HEYGEN_DEFAULT_TEMPLATE_ID", config.templateId],
  ]
    .filter(([, value]) => !value)
    .map(([name]) => name);
}

export function maskIdentifier(value: string): string {
  if (!value) return "nao configurado";
  if (value.length <= 10) return `${value.slice(0, 2)}...${value.slice(-2)}`;
  return `${value.slice(0, 6)}...${value.slice(-4)}`;
}

export async function getHeyGenAvatarLook(config = getHeyGenConfig()) {
  const missing = missingHeyGenConfig(config);
  if (missing.length) {
    throw new Error(`HeyGen config incompleta: ${missing.join(", ")}`);
  }

  const response = await fetch(`${config.apiUrl}/v3/avatars/looks/${config.avatarId}`, {
    headers: {
      "x-api-key": config.apiKey,
      accept: "application/json",
    },
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`HeyGen avatar check failed: ${response.status} ${body.slice(0, 240)}`);
  }

  return response.json() as Promise<unknown>;
}
