import cron from "node-cron";
import { subscriptionService } from "../services/subscription.service";
import { logger } from "../utils/logger";

export const startExpirationJob = (): void => {
  cron.schedule("0 0 * * *", async () => {
    logger.info("Running subscription expiration job");
    try {
      await subscriptionService.expireSubscriptions();
      logger.info("Subscription expiration job completed");
    } catch (error) {
      logger.error("Error in subscription expiration job:", error);
    }
  });

  logger.info("Subscription expiration job scheduled (daily at midnight)");
};
