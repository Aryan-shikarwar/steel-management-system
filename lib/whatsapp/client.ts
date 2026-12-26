// lib/whatsapp/client.ts
/**
 * Official Meta WhatsApp Business Cloud API Client for SteelCore Industrial ERP.
 * Strictly server-side execution.
 */

import { validateExternalHttpsUrl } from "@/lib/security/http";

export interface WhatsAppConfig {
  accessToken: string;
  phoneNumberId: string;
  businessAccountId: string;
  apiVersion: string;
  invoiceTemplate: string;
  reminderTemplate: string;
  isConfigured: boolean;
}

export function getWhatsAppConfig(): WhatsAppConfig {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN || "";
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID || "";
  const businessAccountId = process.env.WHATSAPP_BUSINESS_ACCOUNT_ID || "";
  const apiVersion = process.env.WHATSAPP_API_VERSION || "v21.0";
  const invoiceTemplate = process.env.WHATSAPP_INVOICE_TEMPLATE_NAME || "invoice_generated";
  const reminderTemplate = process.env.WHATSAPP_REMINDER_TEMPLATE_NAME || "payment_reminder";

  const isConfigured = Boolean(accessToken && phoneNumberId);

  return {
    accessToken,
    phoneNumberId,
    businessAccountId,
    apiVersion,
    invoiceTemplate,
    reminderTemplate,
    isConfigured,
  };
}

export interface SendTemplateOptions {
  toPhone: string;
  templateName: string;
  languageCode?: string;
  parameters: string[];
  documentUrl?: string;
  testMode?: boolean;
}

export interface WhatsAppSendResult {
  success: boolean;
  messageId?: string;
  status: "sent" | "delivered" | "failed" | "simulated_test";
  error?: string;
  configured: boolean;
  rawResponse?: any;
}

export function cleanPhoneNumber(rawPhone: string): string {
  // Remove non-digit characters
  let cleaned = rawPhone.replace(/\D/g, "");
  // If Indian 10-digit number without country code, prefix with 91
  if (cleaned.length === 10) {
    cleaned = `91${cleaned}`;
  }
  return cleaned;
}

/**
 * Sends a pre-approved Meta WhatsApp Utility template message.
 */
export async function sendWhatsAppTemplate(
  options: SendTemplateOptions
): Promise<WhatsAppSendResult> {
  const config = getWhatsAppConfig();
  const recipient = cleanPhoneNumber(options.toPhone);

  if (!recipient || recipient.length < 10) {
    return {
      success: false,
      configured: config.isConfigured,
      status: "failed",
      error: `Invalid recipient phone number: "${options.toPhone}". Must be a valid 10-digit or international format.`,
    };
  }

  // Simulation mode for testing / when environment variables are not yet populated
  if (options.testMode || !config.isConfigured) {
    if (!config.isConfigured && !options.testMode) {
      return {
        success: false,
        configured: false,
        status: "failed",
        error:
          "WhatsApp Cloud API credentials not configured in environment. Please set WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID in .env.local or Admin Settings.",
      };
    }

    // Return realistic simulated result for testing
    return {
      success: true,
      configured: config.isConfigured,
      status: "simulated_test",
      messageId: `wamid.SIMULATED_${Date.now()}_${Math.floor(Math.random() * 100000)}`,
      rawResponse: {
        messaging_product: "whatsapp",
        contacts: [{ input: recipient, wa_id: recipient }],
        messages: [{ id: `wamid.SIMULATED_${Date.now()}` }],
        simulation: true,
      },
    };
  }

  // Real Meta WhatsApp Cloud API call
  const url = `https://graph.facebook.com/${config.apiVersion}/${config.phoneNumberId}/messages`;

  const bodyParameters = options.parameters.map((text) => ({
    type: "text",
    text: String(text),
  }));

  const components: any[] = [
    {
      type: "body",
      parameters: bodyParameters,
    },
  ];

  if (options.documentUrl) {
    const urlCheck = validateExternalHttpsUrl(options.documentUrl);
    if (!urlCheck.valid) {
      return {
        success: false,
        configured: config.isConfigured,
        status: "failed",
        error: `Rejected unsafe document URL: ${urlCheck.error}`,
      };
    }
    components.unshift({
      type: "header",
      parameters: [
        {
          type: "document",
          document: {
            link: urlCheck.url,
            filename: `Invoice_${String(options.parameters[1] || "Bill").replace(/[^a-zA-Z0-9._-]/g, "_")}.pdf`,
          },
        },
      ],
    });
  }

  const payload = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: recipient,
    type: "template",
    template: {
      name: options.templateName,
      language: {
        code: options.languageCode || "en",
      },
      components,
    },
  };

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok) {
      const errMsg =
        data?.error?.message ||
        `Meta WhatsApp API returned HTTP ${res.status}: ${res.statusText}`;
      return {
        success: false,
        configured: true,
        status: "failed",
        error: errMsg,
        rawResponse: data,
      };
    }

    const messageId = data?.messages?.[0]?.id || `wamid.${Date.now()}`;
    return {
      success: true,
      configured: true,
      status: "sent",
      messageId,
      rawResponse: data,
    };
  } catch (err: any) {
    return {
      success: false,
      configured: true,
      status: "failed",
      error: err?.message || "Network error connecting to Meta WhatsApp Cloud API.",
    };
  }
}

