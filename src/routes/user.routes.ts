import { Router } from "express";
import { userController } from "../controllers/user.controller";
import { authenticate, requireRole } from "../middleware/auth.middleware";

const router = Router();

router.get("/", authenticate, userController.getUsers.bind(userController));
router.get("/:id", authenticate, userController.getUserById.bind(userController));
router.delete("/:id", authenticate, requireRole(["super_admin"]), userController.deleteUser.bind(userController));

export { router as userRoutes };
