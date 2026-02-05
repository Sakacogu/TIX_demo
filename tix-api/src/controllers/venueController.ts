import type { Request, Response, NextFunction } from "express";
import { createVenue, deleteVenue, getVenueWithUpcomingEvents, listVenues, updateVenue } from "../services/venueService.js";
import { AppError } from "../utils/errors.js";

export async function getVenues(_request: Request, response: Response, next: NextFunction) {
  try {
    const venues = await listVenues();
    return response.status(200).json({ venues });
  } catch (error) {
    return next(error);
  }
}

export async function getVenueDetails(request: Request, response: Response, next: NextFunction) {
  try {
    const venueId = Number(request.params.venueId);
    if (Number.isNaN(venueId)) {
      throw new AppError(400, "VALIDATION_ERROR", "venueId must be a number");
    }

    const result = await getVenueWithUpcomingEvents(venueId);
    return response.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function postVenue(request: Request, response: Response, next: NextFunction) {
  try {
    const venue = await createVenue(request.body);
    return response.status(201).json({ venue });
  } catch (error) {
    return next(error);
  }
}

export async function patchVenue(request: Request, response: Response, next: NextFunction) {
  try {
    const venueId = Number(request.params.venueId);
    if (Number.isNaN(venueId)) {
      throw new AppError(400, "VALIDATION_ERROR", "venueId must be a number");
    }
    const venue = await updateVenue(venueId, request.body);
    return response.status(200).json({ venue });
  } catch (error) {
    return next(error);
  }
}

export async function removeVenue(request: Request, response: Response, next: NextFunction) {
  try {
    const venueId = Number(request.params.venueId);
    if (Number.isNaN(venueId)) {
      throw new AppError(400, "VALIDATION_ERROR", "venueId must be a number");
    }
    const result = await deleteVenue(venueId);
    return response.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}
