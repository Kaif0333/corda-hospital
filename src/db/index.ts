import "server-only";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { databaseConfig } from "./config";
import * as schema from "./schema";

const g = globalThis as unknown as { __corda?: ReturnType<typeof createClient> };
const client = (g.__corda ??= createClient(databaseConfig()));
export const db = drizzle(client, { schema });
export { schema };
