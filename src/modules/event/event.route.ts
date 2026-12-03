import { Router } from "express";
import auth from "../../middleware/auth.middleware.js";
import validate from "../../middleware/validate.middleware.js";
import { eventController } from "./event.controller.js";
import { createEventSchema, updateEventSchema } from "./event.validation.js";

const router = Router();

// POST /api/v1/events (organizers only)
router.post("/", auth("organizer"), validate(createEventSchema), eventController.createEvent);

// GET /api/v1/events?search=... (public)
router.get("/", eventController.getAllEvents);

// GET /api/v1/events/:id (public)
router.get("/:id", eventController.getEventById);

// PATCH /api/v1/events/:id (the organizer who created it)
router.patch("/:id", auth("organizer"), validate(updateEventSchema), eventController.updateEvent);

// DELETE /api/v1/events/:id (the organizer who created it)
router.delete("/:id", auth("organizer"), eventController.deleteEvent);

export const eventRoutes = router;
