import { Router } from "express";
import { paymentController } from "../controllers/payment.controller";
import { authenticate } from "../middleware/auth.middleware";

const router = Router();

router.get("/", authenticate, paymentController.getPayments.bind(paymentController));
router.get("/:id", authenticate, paymentController.getPaymentById.bind(paymentController));

export { router as paymentRoutes };
