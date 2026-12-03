import { Router } from "express";
import auth from "../../middleware/auth.middleware.js";
import validate from "../../middleware/validate.middleware.js";
import { eventController } from "./event.controller.js";
import { createEventSchema, updateEventSchema } from "./event.validation.js";

const router = Router();

router.post("/", auth("organizer"), validate(createEventSchema), eventController.createEvent);

router.get("/", eventController.getAllEvents);

router.get("/:id", eventController.getEventById);

router.patch("/:id", auth("organizer"), validate(updateEventSchema), eventController.updateEvent);

router.delete("/:id", auth("organizer"), eventController.deleteEvent);

export const eventRoutes = router;
