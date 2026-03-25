import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { insertEventSchema } from "@shared/schema";
import { z } from "zod";

export function registerRoutes(server: Server, app: Express) {
  // ---- ROOMS ----
  app.get("/api/rooms", (_req, res) => {
    const rooms = storage.getRooms();
    res.json(rooms);
  });

  app.get("/api/rooms/:id", (req, res) => {
    const room = storage.getRoom(Number(req.params.id));
    if (!room) return res.status(404).json({ message: "Sala nie znaleziona" });
    res.json(room);
  });

  // ---- EQUIPMENT ----
  app.get("/api/equipment", (_req, res) => {
    const items = storage.getEquipment();
    res.json(items);
  });

  app.get("/api/equipment/:id", (req, res) => {
    const item = storage.getEquipmentItem(Number(req.params.id));
    if (!item) return res.status(404).json({ message: "Sprzęt nie znaleziony" });
    res.json(item);
  });

  // ---- EVENTS ----
  app.get("/api/events", (req, res) => {
    const { category, search, roomId } = req.query;
    let result;
    if (search && typeof search === "string") {
      result = storage.searchEvents(search);
    } else if (category && typeof category === "string") {
      result = storage.getEventsByCategory(category);
    } else if (roomId) {
      result = storage.getEventsByRoom(Number(roomId));
    } else {
      result = storage.getEvents();
    }
    res.json(result);
  });

  app.get("/api/events/upcoming", (req, res) => {
    const limit = req.query.limit ? Number(req.query.limit) : 10;
    const upcoming = storage.getUpcomingEvents(limit);
    res.json(upcoming);
  });

  app.get("/api/events/stats", (_req, res) => {
    const stats = storage.getEventStats();
    res.json(stats);
  });

  app.get("/api/events/:id", (req, res) => {
    const event = storage.getEvent(Number(req.params.id));
    if (!event) return res.status(404).json({ message: "Wydarzenie nie znalezione" });
    res.json(event);
  });

  app.post("/api/events", (req, res) => {
    try {
      const data = insertEventSchema.parse(req.body);
      
      // 7-day minimum validation
      const startDate = new Date(data.startDate);
      const now = new Date();
      const diffMs = startDate.getTime() - now.getTime();
      const diffDays = diffMs / (1000 * 60 * 60 * 24);
      
      if (diffDays < 7) {
        return res.status(400).json({
          message: "Wydarzenie musi być zaplanowane co najmniej 7 dni przed datą rozpoczęcia. Pozostało tylko " + Math.max(0, Math.floor(diffDays)) + " dni."
        });
      }

      // Check room availability
      if (data.roomId) {
        const existingEvents = storage.getEventsByRoom(data.roomId);
        const conflict = existingEvents.find(e => {
          if (e.status === "cancelled" || e.status === "rejected") return false;
          const eStart = new Date(e.startDate);
          const eEnd = new Date(e.endDate);
          const newStart = new Date(data.startDate);
          const newEnd = new Date(data.endDate);
          return (newStart < eEnd && newEnd > eStart);
        });
        if (conflict) {
          return res.status(409).json({
            message: `Sala jest już zajęta w wybranym terminie. Kolidujące wydarzenie: "${conflict.title}" (${new Date(conflict.startDate).toLocaleDateString('pl-PL')})`
          });
        }
      }

      const event = storage.createEvent(data);
      res.status(201).json(event);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Błąd walidacji", errors: error.errors });
      }
      return res.status(500).json({ message: "Wystąpił błąd serwera" });
    }
  });

  app.patch("/api/events/:id/status", (req, res) => {
    const { status } = req.body;
    const validStatuses = ["pending", "approved", "rejected", "completed", "cancelled"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: "Nieprawidłowy status" });
    }
    const event = storage.updateEventStatus(Number(req.params.id), status);
    if (!event) return res.status(404).json({ message: "Wydarzenie nie znalezione" });
    res.json(event);
  });
}
