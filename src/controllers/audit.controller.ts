import { Response, NextFunction } from "express";
import pool from "../config/db";
import { successResponse } from "../utils/response";
import { AuthRequest } from "../middleware/auth.middleware";
import { AuditLog } from "../types";

export class AuditController {
  public async getAuditLogs(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const offset = (page - 1) * limit;

      const [logs] = await pool.query<AuditLog[]>(
        `SELECT al.*, a.username as admin_username, u.telegram_id 
         FROM audit_logs al 
         LEFT JOIN admins a ON al.admin_id = a.id 
         LEFT JOIN users u ON al.user_id = u.id 
         ORDER BY al.created_at DESC 
         LIMIT ? OFFSET ?`,
        [limit, offset]
      );

      const [countResult] = await pool.query<any[]>("SELECT COUNT(*) as total FROM audit_logs");
      const total = countResult[0].total;

      successResponse(res, { logs, total, page, limit });
    } catch (error) {
      next(error);
    }
  }
}

export const auditController = new AuditController();
