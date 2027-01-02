import {
  pgTable,
  text,
  boolean,
  check,
  integer,
  index,
  uniqueIndex,
  numeric,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";

export const invites = pgTable("invites", {
  id: uuid("id").defaultRandom().primaryKey(),
  internalKey: text("code").notNull().unique(),
  // Retain the historical flags when diffing the live schema. Neither is an
  // eligibility check on current submissions.
  hotelEligible: boolean("hotel_eligible").notNull().default(false),
  philMode: boolean("phil_mode").notNull().default(false),
  maxGuests: integer("max_guests").notNull().default(2),
  notes: text("notes"),
  address: text("address"),
  deleted: boolean("deleted").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  check("invites_positive_capacity", sql`${table.maxGuests} > 0`),
]);

export const guests = pgTable("guests", {
  id: uuid("id").defaultRandom().primaryKey(),
  inviteId: uuid("invite_id")
    .notNull()
    .references(() => invites.id),
  name: text("name").notNull(),
  isPrimary: boolean("is_primary").notNull().default(true),
  email: text("email"),
  phone: text("phone"),
  attendingFriday: boolean("attending_friday"),
  attendingSaturday: boolean("attending_saturday"),
  mainCoursePreference: text("main_course_preference"),
  dietaryRestrictions: text("dietary_restrictions"),
  plusOneName: text("plus_one_name"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("guests_invite_idx").on(table.inviteId),
  check("guests_name_present", sql`${table.name} ~ '[^[:space:]]'`),
  uniqueIndex("guests_one_primary").on(table.inviteId).where(sql`${table.isPrimary}`),
]);

export const inviteEvents = pgTable("invite_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  inviteId: uuid("invite_id")
    .notNull()
    .references(() => invites.id),
  type: text("type").notNull(), // "view", "belmond_click"
  ip: text("ip"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("invite_events_invite_idx").on(table.inviteId),
]);

export const inviteRelations = relations(invites, ({ many, one }) => ({
  guests: many(guests),
  hotelBookings: one(hotelBookings),
  events: many(inviteEvents),
}));

export const guestRelations = relations(guests, ({ one }) => ({
  invite: one(invites, {
    fields: [guests.inviteId],
    references: [invites.id],
  }),
}));

export const inviteEventRelations = relations(inviteEvents, ({ one }) => ({
  invite: one(invites, {
    fields: [inviteEvents.inviteId],
    references: [invites.id],
  }),
}));

export const hotelBookings = pgTable("hotel_bookings", {
  id: uuid("id").defaultRandom().primaryKey(),
  inviteId: uuid("invite_id")
    .notNull()
    .unique()
    .references(() => invites.id),
  willBook: boolean("will_book"),
  acknowledgedPolicy: boolean("acknowledged_policy").notNull().default(false),
  bookingComplete: boolean("booking_complete").notNull().default(false),
  bookingValue: numeric("booking_value"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const hotelBookingRelations = relations(hotelBookings, ({ one }) => ({
  invite: one(invites, {
    fields: [hotelBookings.inviteId],
    references: [invites.id],
  }),
}));

/**
 * People whose status needs chasing down, independent of the RSVP and address
 * tables — someone who replied but probably cannot come, or who was invited
 * but never appeared in either table at all.
 */
export const followUps = pgTable("follow_ups", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  note: text("note"),
  resolved: boolean("resolved").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const addressSubmissions = pgTable("address_submissions", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  addressLine1: text("address_line_1").notNull(),
  addressLine2: text("address_line_2"),
  city: text("city").notNull(),
  region: text("region").notNull(),
  postalCode: text("postal_code").notNull(),
  country: text("country").notNull(),
  // Hand-set in the admin for people who have not formally RSVP'd:
  // "unknown" (no read on them yet), "yes", "likely_no", or "no".
  status: text("status").notNull().default("unknown"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  check("address_known_status", sql`${table.status} in ('unknown', 'yes', 'likely_no', 'no')`),
]);

// Append-only, intentionally independent of RSVP identity and room inventory.
export const travelPlans = pgTable("travel_plans", {
  id: uuid("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  arrival: text("arrival").notNull(),
  departure: text("departure").notNull(),
  hotel: text("hotel").notNull(),
  introductions: boolean("introductions").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const weekendRecipients = pgTable("weekend_recipients", {
  token: uuid("token").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  household: text("household").notNull(),
});

export const weekendClicks = pgTable("weekend_clicks", {
  id: uuid("id").defaultRandom().primaryKey(),
  token: uuid("token").references(() => weekendRecipients.token),
  target: text("target").notNull(),
  ip: text("ip"),
  location: text("location").notNull(),
  agent: text("agent").notNull(),
  automated: boolean("automated").notNull(),
  clickedAt: timestamp("clicked_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("weekend_clicks_time").on(t.clickedAt),
  index("weekend_clicks_token").on(t.token),
]);
