import { ClientSecretCredential, type AccessToken } from "@azure/identity";
import { env, isLive } from "./env";

export type Audience =
  | "https://graph.microsoft.com/.default"
  | "https://management.azure.com/.default"
  | "https://api.loganalytics.io/.default";

let credential: ClientSecretCredential | null = null;
const tokenCache = new Map<Audience, AccessToken>();

function getCredential(): ClientSecretCredential {
  if (!isLive) throw new Error("getCredential() called in mock mode.");
  if (credential) return credential;
  credential = new ClientSecretCredential(
    env.AZURE_TENANT_ID!,
    env.AZURE_CLIENT_ID!,
    env.AZURE_CLIENT_SECRET!,
  );
  return credential;
}

export async function getToken(audience: Audience): Promise<string> {
  if (!isLive) return "mock-token";
  const cached = tokenCache.get(audience);
  if (cached && cached.expiresOnTimestamp > Date.now() + 60_000) {
    return cached.token;
  }
  const fresh = await getCredential().getToken(audience);
  if (!fresh) throw new Error(`Failed to acquire token for ${audience}`);
  tokenCache.set(audience, fresh);
  return fresh.token;
}

export async function checkTokenHealth(): Promise<
  Record<Audience, { ok: boolean; expiresInSeconds?: number; error?: string }>
> {
  const audiences: Audience[] = [
    "https://graph.microsoft.com/.default",
    "https://management.azure.com/.default",
    "https://api.loganalytics.io/.default",
  ];
  const out: any = {};
  for (const aud of audiences) {
    try {
      if (!isLive) {
        out[aud] = { ok: true, expiresInSeconds: 3599 };
        continue;
      }
      const fresh = await getCredential().getToken(aud);
      if (!fresh) {
        out[aud] = { ok: false, error: "credential returned null" };
        continue;
      }
      tokenCache.set(aud, fresh);
      out[aud] = {
        ok: true,
        expiresInSeconds: Math.max(0, Math.floor((fresh.expiresOnTimestamp - Date.now()) / 1000)),
      };
    } catch (err: any) {
      out[aud] = { ok: false, error: err?.message ?? String(err) };
    }
  }
  return out;
}
