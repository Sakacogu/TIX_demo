import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { cancelBooking, createBooking, listBookingsForUser } from "../services/bookingService.js";
import { AppError } from "../utils/errors.js";

export async function postBooking(request: Request, response: Response, next: NextFunction) {
  try {
    const userId = request.authenticatedUser!.userId;
    const result = await createBooking(userId, request.body);
    return response.status(201).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function getBookings(request: Request, response: Response, next: NextFunction) {
  try {
    const userId = request.authenticatedUser!.userId;
    const bookings = await listBookingsForUser(userId);
    return response.status(200).json({
      bookings,
      meta: {
        count: bookings.length,
        message: bookings.length === 0 ? "No bookings found" : null
      }
    });
  } catch (error) {
    return next(error);
  }
}

export async function postCancelBooking(request: Request, response: Response, next: NextFunction) {
  try {
    const userId = request.authenticatedUser!.userId;
    const bookingId = request.params.bookingId;
    const bookingIdResult = z.string().uuid().safeParse(bookingId);
    if (!bookingIdResult.success) {
      throw new AppError(400, "VALIDATION_ERROR", "bookingId must be a valid UUID");
    }
    const result = await cancelBooking(userId, bookingId);
    return response.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}
