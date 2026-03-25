import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Rooms / Halls available at CDV
export const rooms = sqliteTable("rooms", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  building: text("building").notNull(),
  floor: integer("floor").notNull(),
  capacity: integer("capacity").notNull(),
  type: text("type").notNull(), // "lecture_hall" | "lab" | "conference" | "auditorium" | "outdoor"
  amenities: text("amenities").notNull().default("[]"), // JSON array of strings
  imageUrl: text("image_url"),
});

// Equipment catalog
export const equipment = sqliteTable("equipment", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  category: text("category").notNull(), // "audio" | "video" | "lighting" | "furniture" | "other"
  description: text("description"),
  totalQuantity: integer("total_quantity").notNull().default(1),
  iconName: text("icon_name"), // lucide icon name
});

// Events
export const events = sqliteTable("events", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  description: text("description").notNull(),
  organizer: text("organizer").notNull(),
  organizerEmail: text("organizer_email").notNull(),
  category: text("category").notNull(), // "academic" | "cultural" | "sport" | "workshop" | "conference" | "social" | "other"
  status: text("status").notNull().default("pending"), // "pending" | "approved" | "rejected" | "completed" | "cancelled"
  roomId: integer("room_id").references(() => rooms.id),
  startDate: text("start_date").notNull(), // ISO datetime
  endDate: text("end_date").notNull(), // ISO datetime
  expectedAttendees: integer("expected_attendees").notNull(),
  equipmentIds: text("equipment_ids").notNull().default("[]"), // JSON array of {id, quantity}
  notes: text("notes"),
  createdAt: text("created_at").notNull(),
  isPublic: integer("is_public", { mode: "boolean" }).notNull().default(true),
  priority: text("priority").notNull().default("normal"), // "low" | "normal" | "high" | "urgent"
});

// Insert schemas
export const insertRoomSchema = createInsertSchema(rooms).omit({ id: true });
export const insertEquipmentSchema = createInsertSchema(equipment).omit({ id: true });
export const insertEventSchema = createInsertSchema(events).omit({ id: true, createdAt: true, status: true }).extend({
  title: z.string().min(3, "Tytuł musi mieć min. 3 znaki"),
  description: z.string().min(10, "Opis musi mieć min. 10 znaków"),
  organizer: z.string().min(2, "Podaj imię organizatora"),
  organizerEmail: z.string().email("Podaj poprawny adres email"),
  expectedAttendees: z.number().min(1, "Min. 1 uczestnik"),
});

// Types
export type Room = typeof rooms.$inferSelect;
export type InsertRoom = z.infer<typeof insertRoomSchema>;
export type Equipment = typeof equipment.$inferSelect;
export type InsertEquipment = z.infer<typeof insertEquipmentSchema>;
export type Event = typeof events.$inferSelect;
export type InsertEvent = z.infer<typeof insertEventSchema>;
