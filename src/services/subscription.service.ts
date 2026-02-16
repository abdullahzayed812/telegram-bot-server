import pool from "../config/db";
import { logger } from "../utils/logger";
import { telegramService } from "./telegram.service";
import { Subscription, Payment, Channel, User } from "../types";

export class SubscriptionService {
  public async createSubscription(paymentId: number): Promise<void> {
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      const [payments] = await connection.query<Payment[]>(
        'SELECT * FROM payments WHERE id = ? AND status = "success"',
        [paymentId]
      );

      if (!Array.isArray(payments) || payments.length === 0) {
        throw new Error("Payment not found or not successful");
      }

      const payment = payments[0];

      const [channels] = await connection.query<Channel[]>("SELECT * FROM channels WHERE level = ?", [payment.level]);

      if (!Array.isArray(channels) || channels.length === 0) {
        throw new Error("Channel not found");
      }

      const channel = channels[0];

      const [users] = await connection.query<User[]>("SELECT * FROM users WHERE id = ?", [payment.user_id]);

      if (!Array.isArray(users) || users.length === 0) {
        throw new Error("User not found");
      }

      const user = users[0];

      const inviteLink = await telegramService.createInviteLink(channel.channel_id);

      const endDate = new Date();
      endDate.setDate(endDate.getDate() + channel.duration_days);

      await connection.query(
        `INSERT INTO subscriptions 
         (user_id, payment_id, level, channel_id, status, end_date, invite_link) 
         VALUES (?, ?, ?, ?, 'active', ?, ?)`,
        [payment.user_id, paymentId, payment.level, channel.channel_id, endDate, inviteLink]
      );

      await connection.query(
        `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details) 
         VALUES (?, 'subscription_created', 'subscription', ?, ?)`,
        [payment.user_id, paymentId, `Subscription created for ${channel.channel_name}`]
      );

      await connection.commit();

      await telegramService.sendMessage(
        user.telegram_id,
        `Your subscription is now active!\n\nJoin the channel using this link:\n${inviteLink}\n\nExpires on: ${endDate.toLocaleDateString()}`
      );

      logger.info(`Subscription created for user ${user.telegram_id}`);
    } catch (error) {
      await connection.rollback();
      logger.error("Error creating subscription:", error);
      throw error;
    } finally {
      connection.release();
    }
  }

  public async expireSubscriptions(): Promise<void> {
    const connection = await pool.getConnection();

    try {
      const [expiredSubscriptions] = await connection.query<Subscription[]>(
        `SELECT s.*, u.telegram_id 
         FROM subscriptions s 
         JOIN users u ON s.user_id = u.id 
         WHERE s.status = 'active' AND s.end_date <= NOW()`
      );

      if (!Array.isArray(expiredSubscriptions) || expiredSubscriptions.length === 0) {
        logger.info("No subscriptions to expire");
        return;
      }

      for (const subscription of expiredSubscriptions) {
        try {
          await connection.query('UPDATE subscriptions SET status = "expired" WHERE id = ?', [subscription.id]);

          const user = await this.getUserById(connection, subscription.user_id);
          if (user) {
            await telegramService.removeUserFromChannel(subscription.channel_id, user.telegram_id);
            await telegramService.sendMessage(user.telegram_id, "Your subscription has expired. Use /start to renew.");
          }

          await connection.query(
            `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details) 
             VALUES (?, 'subscription_expired', 'subscription', ?, ?)`,
            [subscription.user_id, subscription.id, "Subscription expired automatically"]
          );

          logger.info(`Subscription ${subscription.id} expired for user ${subscription.user_id}`);
        } catch (error) {
          logger.error(`Failed to expire subscription ${subscription.id}:`, error);
        }
      }
    } catch (error) {
      logger.error("Error expiring subscriptions:", error);
      throw error;
    } finally {
      connection.release();
    }
  }

  private async getUserById(connection: any, userId: number): Promise<User | null> {
    const [users] = await connection.query<User[]>("SELECT * FROM users WHERE id = ?", [userId]);
    return Array.isArray(users) && users.length > 0 ? users[0] : null;
  }
}

export const subscriptionService = new SubscriptionService();
