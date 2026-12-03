import type { Request, Response } from "express";
import parseId from "../../utils/parseId.js";
import { eventService } from "./event.service.js";

const createEvent = async (req: Request, res: Response) => {
  // organizer_id comes from the token, never from the body
  const event = await eventService.createEvent(req.body, req.user!.id);

  res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: event,
  });
};

const getAllEvents = async (req: Request, res: Response) => {
  const search = typeof req.query.search === "string" ? req.query.search.trim() : undefined;
  const events = await eventService.getAllEvents(search);

  res.status(200).json({
    success: true,
    message: "Events retrieved successfully",
    data: events,
  });
};

const getEventById = async (req: Request, res: Response) => {
  const event = await eventService.getEventById(parseId(req.params.id as string));

  res.status(200).json({
    success: true,
    message: "Event retrieved successfully",
    data: event,
  });
};

const updateEvent = async (req: Request, res: Response) => {
  const event = await eventService.updateEvent(
    parseId(req.params.id as string),
    req.user!.id,
    req.body,
  );

  res.status(200).json({
    success: true,
    message: "Event updated successfully",
    data: event,
  });
};

const deleteEvent = async (req: Request, res: Response) => {
  await eventService.deleteEvent(parseId(req.params.id as string), req.user!.id);

  res.status(200).json({
    success: true,
    message: "Event deleted successfully",
    data: null,
  });
};

export const eventController = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};
