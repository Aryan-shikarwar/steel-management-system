import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export async function uploadProductImage(
  file: File
): Promise<{ success: boolean; publicUrl?: string; error?: string }> {
  if (!isSupabaseConfigured()) {
    // When Supabase is unconfigured, create local data URL preview for seamless UI experience
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        resolve({
          success: true,
          publicUrl: e.target?.result as string,
        });
      };
      reader.onerror = () => {
        resolve({ success: false, error: "Failed to read image file locally." });
      };
      reader.readAsDataURL(file);
    });
  }

  try {
    const supabase = createClient();
    const fileExt = file.name.split(".").pop();
    const cleanFileName = file.name
      .replace(/[^a-zA-Z0-9]/g, "-")
      .toLowerCase();
    const filePath = `products/${Date.now()}-${cleanFileName}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from("product-images")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadError) {
      throw uploadError;
    }

    const { data } = supabase.storage
      .from("product-images")
      .getPublicUrl(filePath);

    return {
      success: true,
      publicUrl: data.publicUrl,
    };
  } catch (err: any) {
    console.error("Storage upload error:", err);
    return {
      success: false,
      error: err?.message || "Failed to upload image to Supabase Storage.",
    };
  }
}

