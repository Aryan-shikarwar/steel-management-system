import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatWhatsAppMessage(productName?: string, category?: string) {
  if (productName) {
    return encodeURIComponent(
      `Hello Sri Jenukal Steel & Hardware, I would like to enquire about: ${productName} (${category || "General"}). Please provide price and availability details.`
    );
  }
  return encodeURIComponent(
    "Hello Sri Jenukal Steel & Hardware, I would like to enquire about your steel and hardware products. Please share your catalog and bulk quotation details."
  );
}

