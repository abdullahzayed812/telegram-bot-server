import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { errorResponse } from "../utils/response";
import pool from "../config/db";
import { Admin } from "../types";

export interface AuthRequest extends Request {
  admin?: Admin;
}

export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      errorResponse(res, "No token provided", 401);
      return;
    }

    const token = authHeader.substring(7);

    const decoded = jwt.verify(token, env.JWT_SECRET) as { id: number; username: string };

    const [rows] = await pool.query<Admin[]>("SELECT * FROM admins WHERE id = ? AND is_active = TRUE", [decoded.id]);

    if (rows.length === 0) {
      errorResponse(res, "Invalid token or admin not found", 401);
      return;
    }

    req.admin = rows[0];
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      errorResponse(res, "Invalid token", 401);
      return;
    }
    next(error);
  }
};

export const requireRole = (roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.admin) {
      errorResponse(res, "Unauthorized", 401);
      return;
    }

    if (!roles.includes(req.admin.role)) {
      errorResponse(res, "Insufficient permissions", 403);
      return;
    }

    next();
  };
};
