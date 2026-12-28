// Applies migrations, makes sure one staff login exists and sets a first emergency wait time. Safe to run repeatedly.
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { eq } from "drizzle-orm";
import { randomBytes, randomUUID } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync } from "node:fs";
import { databaseConfig } from "../src/db/config";
import { erStatus, users } from "../src/db/schema";
import { hashPassword } from "../src/lib/password";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

async function main() {
  const config = databaseConfig();
  if (config.url.startsWith("file:")) mkdirSync("data", { recursive: true });
  const client = createClient(config);
  const db = drizzle(client);
  await migrate(db, { migrationsFolder: "./drizzle" });

  let email = process.env.STAFF_EMAIL;
  let password = process.env.STAFF_PASSWORD;
  if (!email || !password) {
    if (process.env.NODE_ENV === "production") {
      console.warn("STAFF_EMAIL and STAFF_PASSWORD are not set, so no staff login was created.");
    } else {
      email = "staff@corda.example";
      password = randomBytes(9).toString("base64url");
      appendFileSync(".env.local", `\nSTAFF_EMAIL=${email}\nSTAFF_PASSWORD=${password}\n`);
      console.log("Created a local staff login. The email and password are in .env.local");
    }
  }
  if (email && password) {
    const passHash = await hashPassword(password);
    const [found] = await db.select().from(users).where(eq(users.email, email.toLowerCase()));
    if (!found) await db.insert(users).values({ id: randomUUID(), name: "Front desk", email: email.toLowerCase(), passHash, role: "staff" });
    else await db.update(users).set({ passHash, role: "staff" }).where(eq(users.id, found.id));
  }
  await db.insert(erStatus).values({ id: 1, waitMinutes: 15, updatedAt: Date.now() }).onConflictDoNothing();
  client.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
