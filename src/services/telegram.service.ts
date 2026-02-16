import { bot } from "../config/telegram";
import pool from "../config/db";
import { logger } from "../utils/logger";
import { TelegramUserState, Channel } from "../types";
import { paymobService } from "./paymob.service";

const userStates = new Map<number, TelegramUserState>();

export class TelegramService {
  public async initialize(): Promise<void> {
    bot.onText(/\/start/, this.handleStart.bind(this));
    bot.on("callback_query", this.handleCallbackQuery.bind(this));
    bot.on("message", this.handleMessage.bind(this));
    logger.info("Telegram bot initialized");
  }

  private async handleStart(msg: any): Promise<void> {
    const chatId = msg.chat.id;
    const telegramId = msg.from.id;

    try {
      const [existingUser] = await pool.query("SELECT id FROM users WHERE telegram_id = ?", [telegramId]);

      if (Array.isArray(existingUser) && existingUser.length === 0) {
        await pool.query("INSERT INTO users (telegram_id, username, first_name, last_name) VALUES (?, ?, ?, ?)", [
          telegramId,
          msg.from.username || null,
          msg.from.first_name || null,
          msg.from.last_name || null,
        ]);
      }

      const [activeSubscriptions] = await pool.query(
        `SELECT s.* FROM subscriptions s 
         JOIN users u ON s.user_id = u.id 
         WHERE u.telegram_id = ? AND s.status = 'active' AND s.end_date > NOW()`,
        [telegramId]
      );

      if (Array.isArray(activeSubscriptions) && activeSubscriptions.length > 0) {
        await bot.sendMessage(
          chatId,
          "You already have an active subscription. You cannot purchase another one until it expires."
        );
        return;
      }

      userStates.set(telegramId, { step: "awaiting_level" });

      const [channels] = await pool.query<Channel[]>(
        "SELECT * FROM channels WHERE is_active = TRUE ORDER BY price_cents ASC"
      );

      const keyboard = {
        inline_keyboard: (channels as Channel[]).map((channel: Channel) => [
          {
            text: `${channel.channel_name} - ${channel.price_cents / 100} EGP`,
            callback_data: `level_${channel.level}`,
          },
        ]),
      };

      await bot.sendMessage(chatId, "Welcome! Please select your subscription level:", { reply_markup: keyboard });
    } catch (error) {
      logger.error("Error in handleStart:", error);
      await bot.sendMessage(chatId, "An error occurred. Please try again later.");
    }
  }

  private async handleCallbackQuery(query: any): Promise<void> {
    const chatId = query.message.chat.id;
    const telegramId = query.from.id;
    const data = query.data;

    try {
      await bot.answerCallbackQuery(query.id);

      if (data.startsWith("level_")) {
        const level = data.replace("level_", "") as "level1" | "level2" | "level3" | "level4";

        const state = userStates.get(telegramId);
        if (!state || state.step !== "awaiting_level") {
          await bot.sendMessage(chatId, "Please start again with /start");
          return;
        }

        state.selected_level = level;
        state.step = "awaiting_name";
        userStates.set(telegramId, state);

        await pool.query("UPDATE users SET selected_level = ? WHERE telegram_id = ?", [level, telegramId]);

        await bot.sendMessage(chatId, "Please enter your full name:");
      }
    } catch (error) {
      logger.error("Error in handleCallbackQuery:", error);
      await bot.sendMessage(chatId, "An error occurred. Please try again.");
    }
  }

  private async handleMessage(msg: any): Promise<void> {
    if (msg.text?.startsWith("/")) return;

    const chatId = msg.chat.id;
    const telegramId = msg.from.id;
    const text = msg.text;

    try {
      const state = userStates.get(telegramId);
      if (!state) return;

      if (state.step === "awaiting_name") {
        state.name = text;
        state.step = "awaiting_phone";
        userStates.set(telegramId, state);

        await bot.sendMessage(chatId, "Please enter your phone number (e.g., +201234567890):");
      } else if (state.step === "awaiting_phone") {
        const phoneRegex = /^\+?\d{10,15}$/;
        if (!phoneRegex.test(text)) {
          await bot.sendMessage(chatId, "Invalid phone number. Please enter a valid phone number:");
          return;
        }

        state.phone = text;
        userStates.set(telegramId, state);

        await pool.query("UPDATE users SET phone = ? WHERE telegram_id = ?", [text, telegramId]);

        const [channels] = await pool.query<Channel[]>("SELECT * FROM channels WHERE level = ? AND is_active = TRUE", [
          state.selected_level,
        ]);

        if (!Array.isArray(channels) || channels.length === 0) {
          await bot.sendMessage(chatId, "Channel not found. Please try again with /start");
          userStates.delete(telegramId);
          return;
        }

        const channel = channels[0];
        const orderId = `order_${telegramId}_${Date.now()}`;

        await pool.query(
          "INSERT INTO payments (user_id, paymob_order_id, amount_cents, level, status) SELECT id, ?, ?, ?, ? FROM users WHERE telegram_id = ?",
          [orderId, channel.price_cents, state.selected_level, "pending", telegramId]
        );

        const paymentUrl = await paymobService.createPaymentRequest(
          channel.price_cents,
          orderId,
          state.name!,
          state.phone!
        );

        await bot.sendMessage(
          chatId,
          `Payment details:\nAmount: ${channel.price_cents / 100} EGP\nDuration: ${
            channel.duration_days
          } days\n\nClick the link below to complete payment:\n${paymentUrl}`
        );

        userStates.delete(telegramId);
      }
    } catch (error) {
      logger.error("Error in handleMessage:", error);
      await bot.sendMessage(chatId, "An error occurred. Please try again with /start");
    }
  }

  public async createInviteLink(channelId: string): Promise<string> {
    try {
      const invite = await bot.createChatInviteLink(channelId, {
        member_limit: 1,
        expire_date: Math.floor(Date.now() / 1000) + 86400,
      });
      return invite.invite_link;
    } catch (error) {
      logger.error("Error creating invite link:", error);
      throw new Error("Failed to create invite link");
    }
  }

  public async removeUserFromChannel(channelId: string, userId: number): Promise<void> {
    try {
      await bot.banChatMember(channelId, userId);
      await bot.unbanChatMember(channelId, userId);
    } catch (error) {
      logger.error("Error removing user from channel:", error);
    }
  }

  public async sendMessage(chatId: number, message: string): Promise<void> {
    try {
      await bot.sendMessage(chatId, message);
    } catch (error) {
      logger.error("Error sending message:", error);
    }
  }
}

export const telegramService = new TelegramService();
