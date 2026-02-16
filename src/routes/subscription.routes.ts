import { Router } from "express";
import { subscriptionController } from "../controllers/subscription.controller";
import { authenticate } from "../middleware/auth.middleware";

const router = Router();

router.get("/", authenticate, subscriptionController.getSubscriptions.bind(subscriptionController));
router.get("/:id", authenticate, subscriptionController.getSubscriptionById.bind(subscriptionController));

export { router as subscriptionRoutes };
