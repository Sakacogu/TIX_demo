import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { createTicketType, deleteTicketType, getTicketTypeById, updateTicketType } from "../services/ticketTypeService.js";
import { AppError } from "../utils/errors.js";

export async function getTicketType(request: Request, response: Response, next: NextFunction) {
  try {
    const ticketTypeId = request.params.ticketTypeId;
    const parsed = z.string().uuid().safeParse(ticketTypeId);
    if (!parsed.success) throw new AppError(400, "VALIDATION_ERROR", "ticketTypeId must be a valid UUID");
    const ticketType = await getTicketTypeById(ticketTypeId);
    return response.status(200).json({ ticketType });
  } catch (error) {
    return next(error);
  }
}

export async function postTicketType(request: Request, response: Response, next: NextFunction) {
  try {
    const ticketType = await createTicketType(request.body);
    return response.status(201).json({ ticketType });
  } catch (error) {
    return next(error);
  }
}

export async function patchTicketType(request: Request, response: Response, next: NextFunction) {
  try {
    const ticketTypeId = request.params.ticketTypeId;
    const parsedId = z.string().uuid().safeParse(ticketTypeId);
    if (!parsedId.success) throw new AppError(400, "VALIDATION_ERROR", "ticketTypeId must be a valid UUID");

    const ticketType = await updateTicketType(ticketTypeId, request.body);
    return response.status(200).json({ ticketType });
  } catch (error) {
    return next(error);
  }
}

export async function removeTicketType(request: Request, response: Response, next: NextFunction) {
  try {
    const ticketTypeId = request.params.ticketTypeId;
    const parsed = z.string().uuid().safeParse(ticketTypeId);
    if (!parsed.success) throw new AppError(400, "VALIDATION_ERROR", "ticketTypeId must be a valid UUID");
    const result = await deleteTicketType(ticketTypeId);
    return response.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}
