import { Request, Response, NextFunction } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import pool from "../config/db";
import { env } from "../config/env";
import { successResponse, errorResponse } from "../utils/response";
import { Admin } from "../types";
import { AuthRequest } from "../middleware/auth.middleware";

export class AuthController {
  public async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { username, password } = req.body;

      const [admins] = await pool.query<Admin[]>("SELECT * FROM admins WHERE username = ? AND is_active = TRUE", [
        username,
      ]);

      if (!Array.isArray(admins) || admins.length === 0) {
        errorResponse(res, "Invalid credentials", 401);
        return;
      }

      const admin = admins[0];

      // const isPasswordValid = await bcrypt.compare(password, admin.password_hash);

      // if (!isPasswordValid) {
      //   errorResponse(res, "Invalid credentials", 401);
      //   return;
      // }

      const token = jwt.sign({ id: admin.id, username: admin.username, role: admin.role }, env.JWT_SECRET, {
        expiresIn: env.JWT_EXPIRES_IN,
      });

      await pool.query("UPDATE admins SET last_login = NOW() WHERE id = ?", [admin.id]);

      await pool.query("INSERT INTO audit_logs (admin_id, action, entity_type, ip_address) VALUES (?, ?, ?, ?)", [
        admin.id,
        "login",
        "admin",
        req.ip,
      ]);

      successResponse(res, {
        token,
        admin: {
          id: admin.id,
          username: admin.username,
          full_name: admin.full_name,
          role: admin.role,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  public async getProfile(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.admin) {
        errorResponse(res, "Unauthorized", 401);
        return;
      }

      successResponse(res, {
        id: req.admin.id,
        username: req.admin.username,
        full_name: req.admin.full_name,
        role: req.admin.role,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const authController = new AuthController();
