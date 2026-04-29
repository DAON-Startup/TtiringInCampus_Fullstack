import { pgTable, text, serial, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const triggersTable = pgTable("triggers", {
  id: serial("id").primaryKey(),
  keyword: text("keyword").notNull(),
  category: text("category"),
  isActive: boolean("is_active").notNull().default(true),
  matchCount: integer("match_count").notNull().default(0),
  userId: integer("user_id").references(() => usersTable.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertTriggerSchema = createInsertSchema(triggersTable).omit({ id: true, createdAt: true });
export type InsertTrigger = z.infer<typeof insertTriggerSchema>;
export type Trigger = typeof triggersTable.$inferSelect;
