export function databaseConfig() {
  const { DATABASE_URL, DATABASE_AUTH_TOKEN, TURSO_DATABASE_URL, TURSO_AUTH_TOKEN } = process.env;
  if (DATABASE_URL) return { url: DATABASE_URL, authToken: DATABASE_AUTH_TOKEN };
  if (TURSO_DATABASE_URL) return { url: TURSO_DATABASE_URL, authToken: TURSO_AUTH_TOKEN };
  return { url: "file:./data/corda.db" };
}
