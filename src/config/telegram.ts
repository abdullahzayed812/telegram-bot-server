import TelegramBot from "node-telegram-bot-api";
import { env } from "./env";

export const bot = new TelegramBot(env.TELEGRAM_BOT_TOKEN, { polling: true });
