import { Router } from "express";
import { authController } from "../controllers/auth.controller";
import { authenticate } from "../middleware/auth.middleware";
import { validateRequest } from "../middleware/validation.middleware";

const router = Router();

router.post(
  "/login",
  validateRequest({
    username: { required: true, type: "string", minLength: 3 },
    password: { required: true, type: "string", minLength: 6 },
  }),
  authController.login.bind(authController)
);

router.get("/profile", authenticate, authController.getProfile.bind(authController));

export { router as authRoutes };
