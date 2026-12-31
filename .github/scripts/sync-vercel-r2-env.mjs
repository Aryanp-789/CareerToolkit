const required = [
  "VERCEL_TOKEN",
  "VERCEL_PROJECT_ID",
  "R2_ACCOUNT_ID",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
  "R2_BUCKET_NAME",
];

for (const name of required) {
  if (!process.env[name]) {
    throw new Error(`Missing GitHub Actions setting: ${name}`);
  }
}

const endpoint = new URL(
  `https://api.vercel.com/v10/projects/${encodeURIComponent(process.env.VERCEL_PROJECT_ID)}/env`,
);
endpoint.searchParams.set("upsert", "true");
if (process.env.VERCEL_TEAM_ID) {
  endpoint.searchParams.set("teamId", process.env.VERCEL_TEAM_ID);
}

const variables = [
  ["R2_ACCOUNT_ID", process.env.R2_ACCOUNT_ID, "encrypted"],
  ["R2_ACCESS_KEY_ID", process.env.R2_ACCESS_KEY_ID, "encrypted"],
  ["R2_SECRET_ACCESS_KEY", process.env.R2_SECRET_ACCESS_KEY, "encrypted"],
  ["R2_BUCKET_NAME", process.env.R2_BUCKET_NAME, "plain"],
];

for (const [key, value, type] of variables) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.VERCEL_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      key,
      value,
      type,
      target: ["production", "preview"],
    }),
  });

  if (!response.ok) {
    let message = "";
    try {
      const result = await response.json();
      message = result.error?.message ?? "";
    } catch {
      // The HTTP status is still useful if the API response is not JSON.
    }
    throw new Error(`Vercel env sync failed for ${key} (HTTP ${response.status})${message ? `: ${message}` : ""}`);
  }

  console.log(`Synced ${key} to Vercel.`);
}
