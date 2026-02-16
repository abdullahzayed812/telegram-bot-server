import { Router, Request, Response, NextFunction } from "express";
import pool from "../config/db";
import { paymobService } from "../services/paymob.service";
import { subscriptionService } from "../services/subscription.service";
import { logger } from "../utils/logger";
import { successResponse, errorResponse } from "../utils/response";
import { Payment } from "../types";

const router = Router();

router.post("/paymob", async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const data = req.body;

    const isValid = paymobService.validateWebhookSignature(data);

    if (!isValid) {
      logger.error("Invalid Paymob webhook signature");
      errorResponse(res, "Invalid signature", 400);
      return;
    }

    const orderId = data.order;
    const transactionId = data.id;
    const success = data.success === "true" || data.success === true;

    const [payments] = await pool.query<Payment[]>("SELECT * FROM payments WHERE paymob_order_id = ?", [orderId]);

    if (!Array.isArray(payments) || payments.length === 0) {
      logger.error(`Payment not found for order ID: ${orderId}`);
      errorResponse(res, "Payment not found", 404);
      return;
    }

    const payment = payments[0];

    if (payment.status !== "pending") {
      logger.info(`Payment ${payment.id} already processed with status: ${payment.status}`);
      successResponse(res, null, "Payment already processed");
      return;
    }

    const newStatus = success ? "success" : "failed";

    await pool.query("UPDATE payments SET status = ?, paymob_transaction_id = ?, payment_method = ? WHERE id = ?", [
      newStatus,
      transactionId,
      data.source_data_type || null,
      payment.id,
    ]);

    if (success) {
      await subscriptionService.createSubscription(payment.id);
      logger.info(`Payment ${payment.id} successful, subscription created`);
    } else {
      logger.info(`Payment ${payment.id} failed`);
    }

    successResponse(res, null, "Webhook processed successfully");
  } catch (error) {
    logger.error("Error processing Paymob webhook:", error);
    next(error);
  }
});

export { router as webhookRoutes };
