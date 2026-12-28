import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

const now = sql`(unixepoch() * 1000)`;

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone").notNull().default(""),
  passHash: text("pass_hash").notNull(),
  role: text("role", { enum: ["patient", "staff"] }).notNull().default("patient"),
  createdAt: integer("created_at").notNull().default(now),
});

export const sessions = sqliteTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: integer("expires_at").notNull(),
});

export const appointments = sqliteTable(
  "appointments",
  {
    id: text("id").primaryKey(),
    ref: text("ref").notNull().unique(),
    doctor: text("doctor").notNull(),
    line: text("line").notNull(),
    startsAt: integer("starts_at").notNull(),
    mode: text("mode", { enum: ["in-person", "video"] }).notNull().default("in-person"),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    email: text("email").notNull(),
    reason: text("reason").notNull().default(""),
    status: text("status", { enum: ["booked", "arrived", "done", "cancelled"] }).notNull().default("booked"),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: integer("created_at").notNull().default(now),
  },
  (t) => [
    // The database itself refuses a double booking, however many people press the button at once.
    uniqueIndex("one_patient_per_slot").on(t.doctor, t.startsAt).where(sql`status <> 'cancelled'`),
    index("appointments_user").on(t.userId),
    index("appointments_time").on(t.startsAt),
  ],
);

export const messages = sqliteTable("messages", {
  id: text("id").primaryKey(),
  topic: text("topic").notNull(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull().default(""),
  body: text("body").notNull(),
  handled: integer("handled", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at").notNull().default(now),
});

export const erStatus = sqliteTable("er_status", {
  id: integer("id").primaryKey(),
  waitMinutes: integer("wait_minutes").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export type Appointment = typeof appointments.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type User = typeof users.$inferSelect;
