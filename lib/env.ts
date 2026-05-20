import { z } from "zod";

const baseSchema = z.object({
  MODE: z.enum(["mock", "live"]).default("mock"),
  AZURE_TENANT_ID: z.string().optional(),
  AZURE_CLIENT_ID: z.string().optional(),
  AZURE_CLIENT_SECRET: z.string().optional(),
  SENTINEL_SUBSCRIPTION_ID: z.string().optional(),
  SENTINEL_RESOURCE_GROUP: z.string().optional(),
  SENTINEL_WORKSPACE_NAME: z.string().optional(),
  LOG_ANALYTICS_WORKSPACE_ID: z.string().optional(),
});

type Env = z.infer<typeof baseSchema>;

const parsed = baseSchema.parse(process.env);

if (parsed.MODE === "live") {
  const required: (keyof Env)[] = [
    "AZURE_TENANT_ID",
    "AZURE_CLIENT_ID",
    "AZURE_CLIENT_SECRET",
    "SENTINEL_SUBSCRIPTION_ID",
    "SENTINEL_RESOURCE_GROUP",
    "SENTINEL_WORKSPACE_NAME",
    "LOG_ANALYTICS_WORKSPACE_ID",
  ];
  const missing = required.filter((k) => !parsed[k]);
  if (missing.length) {
    throw new Error(
      `MODE=live but missing env vars: ${missing.join(", ")}. ` +
        `See .env.example or set MODE=mock to run against bundled fixtures.`,
    );
  }
}

export const env = parsed;
export const isMock = parsed.MODE === "mock";
export const isLive = parsed.MODE === "live";
