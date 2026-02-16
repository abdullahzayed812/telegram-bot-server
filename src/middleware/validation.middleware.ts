import { Request, Response, NextFunction } from "express";
import { errorResponse } from "../utils/response";

export const validateRequest = (schema: Record<string, any>) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const errors: string[] = [];

    for (const [field, rules] of Object.entries(schema)) {
      const value = req.body[field];

      if (rules.required && (value === undefined || value === null || value === "")) {
        errors.push(`${field} is required`);
        continue;
      }

      if (value !== undefined && value !== null && value !== "") {
        if (rules.type === "string" && typeof value !== "string") {
          errors.push(`${field} must be a string`);
        }
        if (rules.type === "number" && typeof value !== "number") {
          errors.push(`${field} must be a number`);
        }
        if (rules.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          errors.push(`${field} must be a valid email`);
        }
        if (rules.minLength && value.length < rules.minLength) {
          errors.push(`${field} must be at least ${rules.minLength} characters`);
        }
        if (rules.maxLength && value.length > rules.maxLength) {
          errors.push(`${field} must be at most ${rules.maxLength} characters`);
        }
      }
    }

    if (errors.length > 0) {
      errorResponse(res, "Validation failed", 400, errors.join(", "));
      return;
    }

    next();
  };
};
