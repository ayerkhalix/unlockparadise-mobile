import { execFileSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
const files = execFileSync(
  "git",
  ["ls-files", "--cached", "--others", "--exclude-standard"],
  { encoding: "utf8" },
)
  .trim()
  .split(/\r?\n/)
  .filter(Boolean);
const bad = [];
for (const file of files) {
  if (!existsSync(file)) continue; // A staged/working-tree deletion is not a release input.
  if (/^(\.env(?!\.example)|artifacts\/|\.expo\/|node_modules\/)/.test(file))
    bad.push(file);
  if (/\.(?:ts|tsx|js|mjs|json|md|ya?ml)$/.test(file)) {
    const text = readFileSync(file, "utf8");
    if (
      /sb_secret_[A-Za-z0-9_-]{16,}|sk_live_[A-Za-z0-9]{12,}|postgres(?:ql)?:\/\/[^\s]+:[^\s]+@|eyJ[A-Za-z0-9_-]{30,}\.[A-Za-z0-9_-]{30,}\./.test(
        text,
      )
    )
      bad.push(file);
    if (
      file.startsWith("src/") &&
      /SUPABASE_SECRET_KEY|SUPABASE_SERVICE_ROLE_KEY|XENDIT_SECRET_KEY|GOOGLE_PLACES_API_KEY/.test(
        text,
      )
    )
      bad.push(file);
  }
}
if (bad.length) {
  console.error("Release check failed:", [...new Set(bad)]);
  process.exit(1);
}
console.log(
  `Checked ${files.length} non-ignored files; no credential patterns or private evidence found.`,
);
