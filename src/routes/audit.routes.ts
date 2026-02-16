import { Router } from "express";
import { auditController } from "../controllers/audit.controller";
import { authenticate, requireRole } from "../middleware/auth.middleware";

const router = Router();

router.get("/", authenticate, requireRole(["super_admin"]), auditController.getAuditLogs.bind(auditController));

export { router as auditRoutes };
