import { Response, NextFunction } from "express";
import pool from "../config/db";
import { userService } from "../services/user.service";
import { successResponse, errorResponse } from "../utils/response";
import { AuthRequest } from "../middleware/auth.middleware";

export class UserController {
  public async getUsers(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;

      const { users, total } = await userService.getAllUsers(page, limit);

      successResponse(res, { users, total, page, limit });
    } catch (error) {
      next(error);
    }
  }

  public async getUserById(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      const user = await userService.getUserById(id);

      if (!user) {
        errorResponse(res, "User not found", 404);
        return;
      }

      successResponse(res, user);
    } catch (error) {
      next(error);
    }
  }

  public async deleteUser(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      await userService.deleteUser(id);

      await pool.query(
        "INSERT INTO audit_logs (admin_id, action, entity_type, entity_id, ip_address) VALUES (?, ?, ?, ?, ?)",
        [req.admin?.id, "delete_user", "user", id, req.ip]
      );

      successResponse(res, null, "User deleted successfully");
    } catch (error) {
      next(error);
    }
  }
}

export const userController = new UserController();
