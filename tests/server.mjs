import { MongoMemoryServer } from "mongodb-memory-server";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
const db = await MongoMemoryServer.create();
const url = "http://127.0.0.1:3219";
const child = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3219"],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      NODE_ENV: "production",
      MONGODB_URI: db.getUri(),
      MONGODB_DB_NAME: "isolated_e2e",
      NEXT_PUBLIC_SITE_URL: url,
      NEXTAUTH_URL: url,
      AUTH_SECRET: randomBytes(32).toString("hex"),
      ADMIN_EMAIL: "",
      AUTH_GOOGLE_ID: "",
      AUTH_GOOGLE_SECRET: "",
      SPOTIFY_REFRESH_TOKEN: "",
      GITHUB_TOKEN: "",
    },
  },
);
for (const event of ["SIGINT", "SIGTERM"])
  process.on(event, () => child.kill());
child.on("exit", async (code) => {
  await db.stop();
  process.exitCode = code ?? 0;
});
