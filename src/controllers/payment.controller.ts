import { Response, NextFunction } from "express";
import pool from "../config/db";
import { successResponse, errorResponse } from "../utils/response";
import { AuthRequest } from "../middleware/auth.middleware";
import { Payment } from "../types";

export class PaymentController {
  public async getPayments(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const offset = (page - 1) * limit;

      const [payments] = await pool.query<Payment[]>(
        `SELECT p.*, u.telegram_id, u.first_name, u.last_name 
         FROM payments p 
         JOIN users u ON p.user_id = u.id 
         ORDER BY p.created_at DESC 
         LIMIT ? OFFSET ?`,
        [limit, offset]
      );

      const [countResult] = await pool.query<any[]>("SELECT COUNT(*) as total FROM payments");
      const total = countResult[0].total;

      successResponse(res, { payments, total, page, limit });
    } catch (error) {
      next(error);
    }
  }

  public async getPaymentById(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseInt(req.params.id);

      const [payments] = await pool.query<Payment[]>(
        `SELECT p.*, u.telegram_id, u.first_name, u.last_name 
         FROM payments p 
         JOIN users u ON p.user_id = u.id 
         WHERE p.id = ?`,
        [id]
      );

      if (!Array.isArray(payments) || payments.length === 0) {
        errorResponse(res, "Payment not found", 404);
        return;
      }

      successResponse(res, payments[0]);
    } catch (error) {
      next(error);
    }
  }
}

export const paymentController = new PaymentController();
