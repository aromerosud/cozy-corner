import { pgTable, uuid, varchar, timestamp } from "drizzle-orm/pg-core";
import { users } from "./users";

export const hydrationCheckIns = pgTable("hydration_check_ins", {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
        .notNull()
        .references(() => users.id, { onDelete: "cascade" }),
    status: varchar("status", { length: 20 }).default("completed").notNull(), // "completed" | "snoozed" | "dismissed"
    recordedAt: timestamp("recorded_at", { withTimezone: true })
        .defaultNow()
        .notNull(),
});