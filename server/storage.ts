import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { eq, desc, and, gte, lte, like, or } from "drizzle-orm";
import {
  rooms, equipment, events,
  type Room, type InsertRoom,
  type Equipment, type InsertEquipment,
  type Event, type InsertEvent,
} from "@shared/schema";

const sqlite = new Database("cdv-events.db");
sqlite.pragma("journal_mode = WAL");
export const db = drizzle(sqlite);

// Auto-create tables
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS rooms (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    building TEXT NOT NULL,
    floor INTEGER NOT NULL,
    capacity INTEGER NOT NULL,
    type TEXT NOT NULL,
    amenities TEXT NOT NULL DEFAULT '[]',
    image_url TEXT
  );

  CREATE TABLE IF NOT EXISTS equipment (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    total_quantity INTEGER NOT NULL DEFAULT 1,
    icon_name TEXT
  );

  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    organizer TEXT NOT NULL,
    organizer_email TEXT NOT NULL,
    category TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    room_id INTEGER REFERENCES rooms(id),
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    expected_attendees INTEGER NOT NULL,
    equipment_ids TEXT NOT NULL DEFAULT '[]',
    notes TEXT,
    created_at TEXT NOT NULL,
    is_public INTEGER NOT NULL DEFAULT 1,
    priority TEXT NOT NULL DEFAULT 'normal'
  );
`);

export interface IStorage {
  // Rooms
  getRooms(): Room[];
  getRoom(id: number): Room | undefined;
  createRoom(room: InsertRoom): Room;
  
  // Equipment
  getEquipment(): Equipment[];
  getEquipmentItem(id: number): Equipment | undefined;
  createEquipment(item: InsertEquipment): Equipment;
  
  // Events
  getEvents(): Event[];
  getEvent(id: number): Event | undefined;
  createEvent(event: InsertEvent): Event;
  updateEventStatus(id: number, status: string): Event | undefined;
  getUpcomingEvents(limit?: number): Event[];
  getEventsByCategory(category: string): Event[];
  getEventsByRoom(roomId: number): Event[];
  searchEvents(query: string): Event[];
  getEventStats(): { total: number; pending: number; approved: number; thisMonth: number; categories: Record<string, number> };
}

export class DatabaseStorage implements IStorage {
  getRooms(): Room[] {
    return db.select().from(rooms).all();
  }

  getRoom(id: number): Room | undefined {
    return db.select().from(rooms).where(eq(rooms.id, id)).get();
  }

  createRoom(room: InsertRoom): Room {
    return db.insert(rooms).values(room).returning().get();
  }

  getEquipment(): Equipment[] {
    return db.select().from(equipment).all();
  }

  getEquipmentItem(id: number): Equipment | undefined {
    return db.select().from(equipment).where(eq(equipment.id, id)).get();
  }

  createEquipment(item: InsertEquipment): Equipment {
    return db.insert(equipment).values(item).returning().get();
  }

  getEvents(): Event[] {
    return db.select().from(events).orderBy(desc(events.startDate)).all();
  }

  getEvent(id: number): Event | undefined {
    return db.select().from(events).where(eq(events.id, id)).get();
  }

  createEvent(event: InsertEvent): Event {
    return db.insert(events).values({
      ...event,
      createdAt: new Date().toISOString(),
      status: "pending",
    }).returning().get();
  }

  updateEventStatus(id: number, status: string): Event | undefined {
    return db.update(events).set({ status }).where(eq(events.id, id)).returning().get();
  }

  getUpcomingEvents(limit = 10): Event[] {
    const now = new Date().toISOString();
    return db.select().from(events)
      .where(and(
        gte(events.startDate, now),
        eq(events.status, "approved")
      ))
      .orderBy(events.startDate)
      .limit(limit)
      .all();
  }

  getEventsByCategory(category: string): Event[] {
    return db.select().from(events).where(eq(events.category, category)).orderBy(desc(events.startDate)).all();
  }

  getEventsByRoom(roomId: number): Event[] {
    return db.select().from(events).where(eq(events.roomId, roomId)).orderBy(desc(events.startDate)).all();
  }

  searchEvents(query: string): Event[] {
    const pattern = `%${query}%`;
    return db.select().from(events)
      .where(or(like(events.title, pattern), like(events.description, pattern), like(events.organizer, pattern)))
      .orderBy(desc(events.startDate))
      .all();
  }

  getEventStats() {
    const allEvents = this.getEvents();
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString();
    
    const categories: Record<string, number> = {};
    allEvents.forEach(e => {
      categories[e.category] = (categories[e.category] || 0) + 1;
    });

    return {
      total: allEvents.length,
      pending: allEvents.filter(e => e.status === "pending").length,
      approved: allEvents.filter(e => e.status === "approved").length,
      thisMonth: allEvents.filter(e => e.startDate >= monthStart && e.startDate <= monthEnd).length,
      categories,
    };
  }
}

export const storage = new DatabaseStorage();

// Seed data
function seedDatabase() {
  const existingRooms = storage.getRooms();
  if (existingRooms.length > 0) return;

  // Seed rooms
  const roomsData: InsertRoom[] = [
    { name: "Aula Magna", building: "Budynek Główny", floor: 0, capacity: 300, type: "auditorium", amenities: JSON.stringify(["projektor", "nagłośnienie", "mikrofon bezprzewodowy", "klimatyzacja", "scena"]) },
    { name: "Sala 101", building: "Budynek Główny", floor: 1, capacity: 60, type: "lecture_hall", amenities: JSON.stringify(["projektor", "tablica", "klimatyzacja"]) },
    { name: "Sala 102", building: "Budynek Główny", floor: 1, capacity: 40, type: "lecture_hall", amenities: JSON.stringify(["projektor", "tablica"]) },
    { name: "Sala 201", building: "Budynek Główny", floor: 2, capacity: 80, type: "lecture_hall", amenities: JSON.stringify(["projektor", "nagłośnienie", "klimatyzacja"]) },
    { name: "Sala konferencyjna A", building: "Budynek B", floor: 1, capacity: 20, type: "conference", amenities: JSON.stringify(["projektor", "tablica interaktywna", "wideokonferencja", "klimatyzacja"]) },
    { name: "Sala konferencyjna B", building: "Budynek B", floor: 1, capacity: 15, type: "conference", amenities: JSON.stringify(["projektor", "wideokonferencja"]) },
    { name: "Laboratorium IT", building: "Budynek C", floor: 0, capacity: 30, type: "lab", amenities: JSON.stringify(["komputery", "projektor", "tablica", "internet szerokopasmowy"]) },
    { name: "Studio multimedialne", building: "Budynek C", floor: 1, capacity: 25, type: "lab", amenities: JSON.stringify(["green screen", "oświetlenie studyjne", "kamera", "mikrofon"]) },
    { name: "Dziedziniec", building: "Teren zewnętrzny", floor: 0, capacity: 500, type: "outdoor", amenities: JSON.stringify(["dostęp do prądu", "parking"]) },
    { name: "Sala 305", building: "Budynek Główny", floor: 3, capacity: 35, type: "lecture_hall", amenities: JSON.stringify(["projektor", "tablica", "klimatyzacja"]) },
  ];
  roomsData.forEach(r => storage.createRoom(r));

  // Seed equipment
  const equipData: InsertEquipment[] = [
    { name: "Projektor multimedialny", category: "video", description: "Projektor Full HD 5000 lm", totalQuantity: 5, iconName: "Projector" },
    { name: "Mikrofon bezprzewodowy", category: "audio", description: "Mikrofon Shure SM58", totalQuantity: 8, iconName: "Mic" },
    { name: "Kolumna głośnikowa", category: "audio", description: "Kolumna aktywna 500W", totalQuantity: 4, iconName: "Speaker" },
    { name: "Laptop prezentacyjny", category: "video", description: "MacBook Pro 16\"", totalQuantity: 3, iconName: "Laptop" },
    { name: "Tablica flipchart", category: "furniture", description: "Tablica z papierem + markery", totalQuantity: 6, iconName: "PenTool" },
    { name: "Oświetlenie sceniczne", category: "lighting", description: "Zestaw reflektorów LED", totalQuantity: 2, iconName: "Lightbulb" },
    { name: "Kamera wideo", category: "video", description: "Kamera Sony FX3", totalQuantity: 2, iconName: "Video" },
    { name: "Stolik wystawowy", category: "furniture", description: "Stolik składany 120x60cm", totalQuantity: 20, iconName: "Table" },
    { name: "Krzesła składane", category: "furniture", description: "Krzesło składane (paczka 10szt)", totalQuantity: 10, iconName: "Armchair" },
    { name: "Ekran projekcyjny", category: "video", description: "Ekran na statywie 200x150cm", totalQuantity: 3, iconName: "Monitor" },
    { name: "Mixer audio", category: "audio", description: "Mixer 12-kanałowy", totalQuantity: 2, iconName: "SlidersHorizontal" },
    { name: "Roll-up reklamowy", category: "other", description: "Stojak roll-up 85x200cm", totalQuantity: 10, iconName: "Flag" },
  ];
  equipData.forEach(e => storage.createEquipment(e));

  // Seed events
  const eventsData: InsertEvent[] = [
    {
      title: "Dzień Otwarty CDV 2026",
      description: "Zapraszamy przyszłych studentów i ich rodziny na Dzień Otwarty Collegium Da Vinci. Prezentacje kierunków, warsztaty, zwiedzanie kampusu.",
      organizer: "Dział Rekrutacji",
      organizerEmail: "rekrutacja@cdv.pl",
      category: "academic",
      roomId: 1,
      startDate: "2026-04-15T10:00:00.000Z",
      endDate: "2026-04-15T16:00:00.000Z",
      expectedAttendees: 250,
      equipmentIds: JSON.stringify([{id: 1, quantity: 2}, {id: 2, quantity: 3}, {id: 3, quantity: 2}]),
      notes: "Wymagane catering i materiały promocyjne",
      isPublic: true,
      priority: "high",
    },
    {
      title: "Hackathon AI & Data Science",
      description: "24-godzinny hackathon z zakresu sztucznej inteligencji i analizy danych. Nagrody: staże w partnerskich firmach IT.",
      organizer: "Koło Naukowe IT",
      organizerEmail: "it-kolo@cdv.pl",
      category: "workshop",
      roomId: 7,
      startDate: "2026-04-20T09:00:00.000Z",
      endDate: "2026-04-21T09:00:00.000Z",
      expectedAttendees: 30,
      equipmentIds: JSON.stringify([{id: 4, quantity: 2}]),
      notes: "Potrzebny stabilny internet, dostęp do zasilania na każdym stanowisku",
      isPublic: true,
      priority: "normal",
    },
    {
      title: "Konferencja Design Thinking",
      description: "Międzynarodowa konferencja poświęcona metodologii Design Thinking w edukacji. Prelegenci z Polski, Niemiec i Holandii.",
      organizer: "Wydział Grafiki i Komunikacji Wizualnej",
      organizerEmail: "grafika@cdv.pl",
      category: "conference",
      roomId: 4,
      startDate: "2026-05-10T09:00:00.000Z",
      endDate: "2026-05-10T17:00:00.000Z",
      expectedAttendees: 75,
      equipmentIds: JSON.stringify([{id: 1, quantity: 1}, {id: 2, quantity: 2}, {id: 5, quantity: 3}]),
      notes: "Tłumaczenie symultaniczne PL/EN",
      isPublic: true,
      priority: "high",
    },
    {
      title: "Turniej e-sportowy CDV League",
      description: "Turniej League of Legends i CS2 dla studentów CDV. Streamy live na Twitchu.",
      organizer: "Samorząd Studencki",
      organizerEmail: "samorzad@cdv.pl",
      category: "social",
      roomId: 7,
      startDate: "2026-04-25T14:00:00.000Z",
      endDate: "2026-04-25T22:00:00.000Z",
      expectedAttendees: 25,
      equipmentIds: JSON.stringify([{id: 3, quantity: 2}, {id: 6, quantity: 1}]),
      isPublic: true,
      priority: "normal",
    },
    {
      title: "Warsztaty CV i rozmowa kwalifikacyjna",
      description: "Praktyczne warsztaty z pisania CV i przygotowania do rozmów kwalifikacyjnych prowadzone przez HR z firm partnerskich.",
      organizer: "Biuro Karier CDV",
      organizerEmail: "kariera@cdv.pl",
      category: "workshop",
      roomId: 2,
      startDate: "2026-04-08T10:00:00.000Z",
      endDate: "2026-04-08T14:00:00.000Z",
      expectedAttendees: 50,
      equipmentIds: JSON.stringify([{id: 1, quantity: 1}, {id: 5, quantity: 5}]),
      isPublic: true,
      priority: "normal",
    },
    {
      title: "Gala Absolwentów 2026",
      description: "Uroczysta gala wręczenia dyplomów połączona z bankietem i występami artystycznymi.",
      organizer: "Rektorat",
      organizerEmail: "rektorat@cdv.pl",
      category: "cultural",
      roomId: 1,
      startDate: "2026-06-28T17:00:00.000Z",
      endDate: "2026-06-28T23:00:00.000Z",
      expectedAttendees: 280,
      equipmentIds: JSON.stringify([{id: 2, quantity: 4}, {id: 3, quantity: 4}, {id: 6, quantity: 2}, {id: 7, quantity: 2}]),
      notes: "Wymaga koordynacji z ochroną, catering formalny",
      isPublic: true,
      priority: "urgent",
    },
    {
      title: "Międzywydziałowy Turniej Piłki Nożnej",
      description: "Rywalizacja drużyn z poszczególnych wydziałów CDV na boisku szkolnym.",
      organizer: "Koło Sportowe CDV",
      organizerEmail: "sport@cdv.pl",
      category: "sport",
      roomId: 9,
      startDate: "2026-05-18T10:00:00.000Z",
      endDate: "2026-05-18T17:00:00.000Z",
      expectedAttendees: 120,
      equipmentIds: JSON.stringify([{id: 3, quantity: 2}, {id: 2, quantity: 1}]),
      isPublic: true,
      priority: "normal",
    },
  ];

  eventsData.forEach(e => storage.createEvent(e));

  // Approve some events
  storage.updateEventStatus(1, "approved");
  storage.updateEventStatus(2, "approved");
  storage.updateEventStatus(3, "approved");
  storage.updateEventStatus(4, "approved");
  storage.updateEventStatus(5, "approved");
  storage.updateEventStatus(6, "pending");
  storage.updateEventStatus(7, "approved");
}

seedDatabase();
