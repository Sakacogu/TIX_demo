import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { eventListQuerySchema } from "../schemas/eventSchemas.js";
import { createEvent, deleteEvent, getEventDetails, listUpcomingEvents, updateEvent } from "../services/eventService.js";
import { AppError } from "../utils/errors.js";

export async function getEvents(request: Request, response: Response, next: NextFunction) {
  try {
    const parsedQuery = eventListQuerySchema.safeParse(request.query);
    if (!parsedQuery.success) {
      throw new AppError(400, "VALIDATION_ERROR", "Query validation failed", parsedQuery.error.flatten());
    }

    const events = await listUpcomingEvents(parsedQuery.data);
    return response.status(200).json({
      events,
      meta: {
        count: events.length,
        message: events.length === 0 ? "No events found" : null
      }
    });
  } catch (error) {
    return next(error);
  }
}

export async function getEvent(request: Request, response: Response, next: NextFunction) {
  try {
    const eventId = request.params.eventId;
    const eventIdResult = z.string().uuid().safeParse(eventId);
    if (!eventIdResult.success) {
      throw new AppError(400, "VALIDATION_ERROR", "eventId must be a valid UUID");
    }
    const event = await getEventDetails(eventId);
    return response.status(200).json({ event });
  } catch (error) {
    return next(error);
  }
}

export async function postEvent(request: Request, response: Response, next: NextFunction) {
  try {
    const event = await createEvent(request.body);
    return response.status(201).json({ event });
  } catch (error) {
    return next(error);
  }
}

export async function patchEvent(request: Request, response: Response, next: NextFunction) {
  try {
    const eventId = request.params.eventId;
    const eventIdResult = z.string().uuid().safeParse(eventId);
    if (!eventIdResult.success) {
      throw new AppError(400, "VALIDATION_ERROR", "eventId must be a valid UUID");
    }
    const event = await updateEvent(eventId, request.body);
    return response.status(200).json({ event });
  } catch (error) {
    return next(error);
  }
}

export async function removeEvent(request: Request, response: Response, next: NextFunction) {
  try {
    const eventId = request.params.eventId;
    const eventIdResult = z.string().uuid().safeParse(eventId);
    if (!eventIdResult.success) {
      throw new AppError(400, "VALIDATION_ERROR", "eventId must be a valid UUID");
    }
    const result = await deleteEvent(eventId);
    return response.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}
