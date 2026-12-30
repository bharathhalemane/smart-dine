// Stops a deploy that still has placeholder business details. Locally it only warns, so day-to-day builds keep working.
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../src/site.ts", import.meta.url), "utf8");
const missing = [...source.matchAll(/^\s*(\w+):\s*"(TODO:[^"]*)"/gm)].map((m) => m[1]);
if (missing.length === 0) {
  console.log("site details: all filled in");
} else {
  const strict = Boolean(process.env.VERCEL || process.env.NETLIFY || process.env.SITE_STRICT);
  console.log(`${strict ? "ERROR" : "Warning"}: fill in src/site.ts before publishing. Missing: ${missing.join(", ")}`);
  if (strict) process.exit(1);
}
