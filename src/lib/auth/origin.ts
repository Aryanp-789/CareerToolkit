const LOCAL_ORIGINS = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:3001",
  "http://127.0.0.1:3001",
];

const PRODUCTION_ORIGIN = "https://career-toolkit-git-main-aryan-patils-projects-52e168fa.vercel.app";

function originFromUrl(value: string | undefined) {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.origin;
  } catch {
    return null;
  }
}

function firstValue(value: string | null) {
  return value?.split(",")[0]?.trim() || null;
}

export function allowedOrigins(appUrl: string | undefined, vercelUrl: string | undefined) {
  const origins = new Set<string>([...LOCAL_ORIGINS, PRODUCTION_ORIGIN]);
  const configured = originFromUrl(appUrl);
  if (configured) origins.add(configured);
  const vercelHost = vercelUrl?.trim().replace(/^https?:\/\//i, "").replace(/\/$/, "");
  if (vercelHost) origins.add(`https://${vercelHost}`);
  return origins;
}

export function resolveAppOrigin(input: {
  forwardedHost: string | null;
  forwardedProto: string | null;
  host: string | null;
  appUrl: string | undefined;
  vercelUrl: string | undefined;
}) {
  const allowed = allowedOrigins(input.appUrl, input.vercelUrl);
  const host = firstValue(input.forwardedHost) ?? firstValue(input.host);
  const proto = firstValue(input.forwardedProto) ?? (host?.startsWith("localhost") || host?.startsWith("127.0.0.1") ? "http" : "https");
  if (host && (proto === "http" || proto === "https")) {
    const origin = `${proto}://${host}`;
    if (allowed.has(origin)) return origin;
  }

  const configured = originFromUrl(input.appUrl);
  if (configured && allowed.has(configured)) return configured;

  const vercelHost = input.vercelUrl?.trim().replace(/^https?:\/\//i, "").replace(/\/$/, "");
  if (vercelHost) return `https://${vercelHost}`;
  return "http://localhost:3000";
}

export async function appOrigin() {
  const { headers } = await import("next/headers");
  const headerStore = await headers();
  return resolveAppOrigin({
    forwardedHost: headerStore.get("x-forwarded-host"),
    forwardedProto: headerStore.get("x-forwarded-proto"),
    host: headerStore.get("host"),
    appUrl: process.env.NEXT_PUBLIC_APP_URL,
    vercelUrl: process.env.VERCEL_URL,
  });
}
