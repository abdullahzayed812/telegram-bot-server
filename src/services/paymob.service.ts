import axios from "axios";
import crypto from "crypto";
import { paymobConfig } from "../config/paymob";
import { logger } from "../utils/logger";
import { PaymobAuthResponse, PaymobOrderResponse, PaymobPaymentKeyResponse } from "../types";

export class PaymobService {
  private async getAuthToken(): Promise<string> {
    try {
      const response = await axios.post<PaymobAuthResponse>(`${paymobConfig.baseUrl}/auth/tokens`, {
        api_key: paymobConfig.apiKey,
      });
      return response.data.token;
    } catch (error) {
      logger.error("Failed to get Paymob auth token:", error);
      throw new Error("Failed to authenticate with Paymob");
    }
  }

  private async createOrder(authToken: string, amountCents: number, orderId: string): Promise<number> {
    try {
      const response = await axios.post<PaymobOrderResponse>(`${paymobConfig.baseUrl}/ecommerce/orders`, {
        auth_token: authToken,
        delivery_needed: false,
        amount_cents: amountCents,
        currency: "EGP",
        merchant_order_id: orderId,
      });
      return response.data.id;
    } catch (error) {
      logger.error("Failed to create Paymob order:", error);
      throw new Error("Failed to create payment order");
    }
  }

  private async getPaymentKey(
    authToken: string,
    amountCents: number,
    orderId: number,
    billingData: any
  ): Promise<string> {
    try {
      const response = await axios.post<PaymobPaymentKeyResponse>(`${paymobConfig.baseUrl}/acceptance/payment_keys`, {
        auth_token: authToken,
        amount_cents: amountCents,
        expiration: 3600,
        order_id: orderId,
        billing_data: billingData,
        currency: "EGP",
        integration_id: parseInt(paymobConfig.integrationId, 10),
      });
      return response.data.token;
    } catch (error) {
      logger.error("Failed to get Paymob payment key:", error);
      throw new Error("Failed to generate payment key");
    }
  }

  public async createPaymentRequest(
    amountCents: number,
    orderId: string,
    firstName: string,
    phone: string
  ): Promise<string> {
    try {
      const authToken = await this.getAuthToken();
      const paymobOrderId = await this.createOrder(authToken, amountCents, orderId);

      const billingData = {
        first_name: firstName,
        last_name: "-",
        email: "user@example.com",
        phone_number: phone,
        apartment: "NA",
        floor: "NA",
        street: "NA",
        building: "NA",
        shipping_method: "NA",
        postal_code: "NA",
        city: "NA",
        country: "EG",
        state: "NA",
      };

      const paymentKey = await this.getPaymentKey(authToken, amountCents, paymobOrderId, billingData);

      return `https://accept.paymob.com/api/acceptance/iframes/${paymobConfig.iframeId}?payment_token=${paymentKey}`;
    } catch (error) {
      logger.error("Failed to create payment request:", error);
      throw error;
    }
  }

  public validateWebhookSignature(data: any): boolean {
    try {
      const {
        amount_cents,
        created_at,
        currency,
        error_occured,
        has_parent_transaction,
        id,
        integration_id,
        is_3d_secure,
        is_auth,
        is_capture,
        is_refunded,
        is_standalone_payment,
        is_voided,
        order,
        owner,
        pending,
        source_data_pan,
        source_data_sub_type,
        source_data_type,
        success,
        hmac,
      } = data;

      const concatenatedString = [
        amount_cents,
        created_at,
        currency,
        error_occured,
        has_parent_transaction,
        id,
        integration_id,
        is_3d_secure,
        is_auth,
        is_capture,
        is_refunded,
        is_standalone_payment,
        is_voided,
        order,
        owner,
        pending,
        source_data_pan,
        source_data_sub_type,
        source_data_type,
        success,
      ].join("");

      const hash = crypto.createHmac("sha512", paymobConfig.hmacSecret).update(concatenatedString).digest("hex");

      return hash === hmac;
    } catch (error) {
      logger.error("Failed to validate webhook signature:", error);
      return false;
    }
  }
}

export const paymobService = new PaymobService();
