import { Response, NextFunction } from "express";
import pool from "../config/db";
import { successResponse, errorResponse } from "../utils/response";
import { AuthRequest } from "../middleware/auth.middleware";
import { Subscription } from "../types";

export class SubscriptionController {
  public async getSubscriptions(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const offset = (page - 1) * limit;

      const [subscriptions] = await pool.query<Subscription[]>(
        `SELECT s.*, u.telegram_id, u.first_name, u.last_name, c.channel_name 
         FROM subscriptions s 
         JOIN users u ON s.user_id = u.id 
         JOIN channels c ON s.channel_id = c.channel_id 
         ORDER BY s.created_at DESC 
         LIMIT ? OFFSET ?`,
        [limit, offset]
      );

      const [countResult] = await pool.query<any[]>("SELECT COUNT(*) as total FROM subscriptions");
      const total = countResult[0].total;

      successResponse(res, { subscriptions, total, page, limit });
    } catch (error) {
      next(error);
    }
  }

  public async getSubscriptionById(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseInt(req.params.id);

      const [subscriptions] = await pool.query<Subscription[]>(
        `SELECT s.*, u.telegram_id, u.first_name, u.last_name, c.channel_name 
         FROM subscriptions s 
         JOIN users u ON s.user_id = u.id 
         JOIN channels c ON s.channel_id = c.channel_id 
         WHERE s.id = ?`,
        [id]
      );

      if (!Array.isArray(subscriptions) || subscriptions.length === 0) {
        errorResponse(res, "Subscription not found", 404);
        return;
      }

      successResponse(res, subscriptions[0]);
    } catch (error) {
      next(error);
    }
  }
}

export const subscriptionController = new SubscriptionController();
