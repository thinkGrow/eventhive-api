import { Router } from "express";
import auth from "../../middleware/auth.middleware";
import validate from "../../middleware/validate.middleware";
import { eventController } from "./event.controller";
import { createEventSchema, updateEventSchema } from "./event.validation";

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
