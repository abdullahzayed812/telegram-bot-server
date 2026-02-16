import dotenv from "dotenv";

dotenv.config();

interface EnvConfig {
  NODE_ENV: string;
  PORT: number;
  DB_HOST: string;
  DB_PORT: number;
  DB_USER: string;
  DB_PASSWORD: string;
  DB_NAME: string;
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
  TELEGRAM_BOT_TOKEN: string;
  PAYMOB_API_KEY: string;
  PAYMOB_INTEGRATION_ID: string;
  PAYMOB_HMAC_SECRET: string;
  PAYMOB_IFRAME_ID: string;
  FRONTEND_URL: string;
  WEBHOOK_URL: string;
}

const getEnvVar = (key: string, defaultValue?: string): string => {
  const value = process.env[key] || defaultValue;
  if (!value) {
    throw new Error(`Missing environment variable: ${key}`);
  }
  return value;
};

export const env: EnvConfig = {
  NODE_ENV: getEnvVar("NODE_ENV", "development"),
  PORT: parseInt(getEnvVar("PORT", "5000"), 10),
  DB_HOST: getEnvVar("DB_HOST"),
  DB_PORT: parseInt(getEnvVar("DB_PORT", "3306"), 10),
  DB_USER: getEnvVar("DB_USER"),
  DB_PASSWORD: getEnvVar("DB_PASSWORD"),
  DB_NAME: getEnvVar("DB_NAME"),
  JWT_SECRET: getEnvVar("JWT_SECRET"),
  JWT_EXPIRES_IN: getEnvVar("JWT_EXPIRES_IN", "7d"),
  TELEGRAM_BOT_TOKEN: getEnvVar("TELEGRAM_BOT_TOKEN"),
  PAYMOB_API_KEY: getEnvVar("PAYMOB_API_KEY"),
  PAYMOB_INTEGRATION_ID: getEnvVar("PAYMOB_INTEGRATION_ID"),
  PAYMOB_HMAC_SECRET: getEnvVar("PAYMOB_HMAC_SECRET"),
  PAYMOB_IFRAME_ID: getEnvVar("PAYMOB_IFRAME_ID"),
  FRONTEND_URL: getEnvVar("FRONTEND_URL"),
  WEBHOOK_URL: getEnvVar("WEBHOOK_URL"),
};
