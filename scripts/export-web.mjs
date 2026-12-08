import { existsSync, mkdirSync, renameSync, rmSync, cpSync } from "node:fs";
import { join } from "node:path";
import { execSync } from "node:child_process";

const root = process.cwd();
const apiDir = join(root, "src/app/api");
const apiBackup = join(root, ".api-backup");
const outDir = join(root, ".next-export");
const exportOut = outDir;
const www = join(root, "native/www");

function restore() {
  if (existsSync(apiBackup)) {
    rmSync(apiDir, { recursive: true, force: true });
    renameSync(apiBackup, apiDir);
  }
}

try {
  restore();
  if (existsSync(apiDir)) renameSync(apiDir, apiBackup);
  rmSync(outDir, { recursive: true, force: true });

  console.log("Exporting static web build…");
  execSync("bun run next build", {
    stdio: "inherit",
    env: { ...process.env, STATIC_EXPORT: "1", NODE_ENV: "production" },
  });

  if (!existsSync(exportOut)) throw new Error("Static export folder not found");

  rmSync(www, { recursive: true, force: true });
  mkdirSync(www, { recursive: true });
  cpSync(exportOut, www, { recursive: true });
  rmSync(join(www, "downloads"), { recursive: true, force: true });
  console.log("Copied static build to native/www");
} finally {
  restore();
}
