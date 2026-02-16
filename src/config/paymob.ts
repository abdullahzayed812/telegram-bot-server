import { env } from "./env";

export const paymobConfig = {
  apiKey: env.PAYMOB_API_KEY,
  integrationId: env.PAYMOB_INTEGRATION_ID,
  hmacSecret: env.PAYMOB_HMAC_SECRET,
  iframeId: env.PAYMOB_IFRAME_ID,
  baseUrl: "https://accept.paymob.com/api",
};
