const defaultBaseUrl = "https://api.heygen.com";

export type HeyGenConfig = {
  apiKey: string;
  avatarId: string;
  voiceId: string;
  templateId: string;
  apiUrl: string;
};

export type HeyGenRenderPreflight = {
  ok: boolean;
  avatarId: string;
  walletRemainingUsd: number | null;
  minimumWalletUsd: number;
  checkedAt: string;
  reason?: string;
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

export function getMinimumHeyGenWalletUsd() {
  const raw = process.env.HEYGEN_MIN_WALLET_BALANCE_USD ?? "1";
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : 1;
}

export function canSubmitPaidHeyGenRender(walletRemainingUsd: number | null, minimumWalletUsd = getMinimumHeyGenWalletUsd()) {
  return typeof walletRemainingUsd === "number" && walletRemainingUsd >= minimumWalletUsd;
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

export async function getHeyGenApiWalletBalance(config = getHeyGenConfig()): Promise<number | null> {
  if (!config.apiKey) throw new Error("HeyGen config incompleta: HEYGEN_API_KEY");

  const response = await fetch(`${config.apiUrl}/v3/users/me`, {
    headers: { "x-api-key": config.apiKey, accept: "application/json" },
  });
  const body = await response.json() as { data?: { wallet?: { remaining_balance?: unknown } }; error?: { message?: string } | string };
  if (!response.ok) {
    const error = typeof body.error === "string" ? body.error : body.error?.message;
    throw new Error(`HeyGen user check failed: ${response.status} ${error ?? "erro desconhecido"}`);
  }

  const balance = body.data?.wallet?.remaining_balance;
  return typeof balance === "number" ? balance : null;
}

export async function runHeyGenRenderPreflight(input: { avatarId: string; config?: HeyGenConfig }): Promise<HeyGenRenderPreflight> {
  const baseConfig = input.config ?? getHeyGenConfig();
  const config = { ...baseConfig, avatarId: input.avatarId };
  const minimumWalletUsd = getMinimumHeyGenWalletUsd();
  const checkedAt = new Date().toISOString();
  const missing = missingHeyGenConfig(config);
  if (missing.length) {
    return { ok: false, avatarId: input.avatarId, walletRemainingUsd: null, minimumWalletUsd, checkedAt, reason: `Config incompleta: ${missing.join(", ")}` };
  }

  try {
    await getHeyGenAvatarLook(config);
    const walletRemainingUsd = await getHeyGenApiWalletBalance(config);
    if (!canSubmitPaidHeyGenRender(walletRemainingUsd, minimumWalletUsd)) {
      return {
        ok: false,
        avatarId: input.avatarId,
        walletRemainingUsd,
        minimumWalletUsd,
        checkedAt,
        reason: `Saldo API insuficiente: ${walletRemainingUsd ?? "desconhecido"} USD; minimo operacional ${minimumWalletUsd} USD`,
      };
    }

    return { ok: true, avatarId: input.avatarId, walletRemainingUsd, minimumWalletUsd, checkedAt };
  } catch (error) {
    return {
      ok: false,
      avatarId: input.avatarId,
      walletRemainingUsd: null,
      minimumWalletUsd,
      checkedAt,
      reason: error instanceof Error ? error.message : "Falha desconhecida no preflight HeyGen",
    };
  }
}

export async function createHeyGenVideo(input: {
  title: string;
  script: string;
  config?: HeyGenConfig;
}) {
  const config = input.config ?? getHeyGenConfig();
  const missing = missingHeyGenConfig(config);
  if (missing.length) {
    throw new Error(`HeyGen config incompleta: ${missing.join(", ")}`);
  }

  const response = await fetch(`${config.apiUrl}/v2/video/generate`, {
    method: "POST",
    headers: {
      "x-api-key": config.apiKey,
      accept: "application/json",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      title: input.title,
      video_inputs: [
        {
          character: {
            type: "avatar",
            avatar_id: config.avatarId,
            avatar_style: "normal",
          },
          voice: {
            type: "text",
            input_text: input.script,
            voice_id: config.voiceId,
          },
        },
      ],
      dimension: { width: 1080, height: 1920 },
      caption: true,
      test: false,
    }),
  });

  const body = await response.json() as { data?: { video_id?: string }; error?: { message?: string } | string };
  if (!response.ok || !body.data?.video_id) {
    const error = typeof body.error === "string" ? body.error : body.error?.message;
    throw new Error(`HeyGen render failed: ${response.status} ${error ?? "resposta sem video_id"}`);
  }

  return { videoId: body.data.video_id };
}

export async function getHeyGenVideoStatus(videoId: string, config = getHeyGenConfig()) {
  if (!config.apiKey) throw new Error("HeyGen config incompleta: HEYGEN_API_KEY");

  const response = await fetch(`${config.apiUrl}/v1/video_status.get?video_id=${encodeURIComponent(videoId)}`, {
    headers: { "x-api-key": config.apiKey, accept: "application/json" },
  });
  const body = await response.json() as { data?: unknown; error?: { message?: string } | string };
  if (!response.ok) {
    const error = typeof body.error === "string" ? body.error : body.error?.message;
    throw new Error(`HeyGen status failed: ${response.status} ${error ?? "erro desconhecido"}`);
  }

  return body.data;
}