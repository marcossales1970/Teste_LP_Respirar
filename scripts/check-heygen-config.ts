import { existsSync, readFileSync } from "node:fs";
import { getHeyGenAvatarLook, getHeyGenConfig, maskIdentifier, missingHeyGenConfig } from "../lib/heygen";

function loadEnv() {
  for (const file of [".env.local", ".env"]) {
    if (!existsSync(file)) continue;
    for (const raw of readFileSync(file, "utf8").split(/\r?\n/)) {
      const line = raw.trim();
      const index = line.indexOf("=");
      if (!line || line.startsWith("#") || index < 1) continue;
      const name = line.slice(0, index).trim();
      const value = line.slice(index + 1).trim().replace(/^(['"])(.*)\1$/, "$2");
      if (!process.env[name]) process.env[name] = value;
    }
  }
}

loadEnv();

const config = getHeyGenConfig();
const missing = missingHeyGenConfig(config);

if (missing.length) {
  console.error(`HeyGen config incompleta: ${missing.join(", ")}`);
  process.exit(1);
}

console.log(`HEYGEN_DEFAULT_AVATAR_ID=${maskIdentifier(config.avatarId)}`);
console.log(`HEYGEN_DEFAULT_VOICE_ID=${maskIdentifier(config.voiceId)}`);
console.log(`HEYGEN_DEFAULT_TEMPLATE_ID=${maskIdentifier(config.templateId)}`);

await getHeyGenAvatarLook(config);
console.log("HeyGen avatar check: ok");
