import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { validateImageUploadMeta } from "@/lib/validations/schemas";

export async function uploadProductImage(
  file: File
): Promise<{ success: boolean; publicUrl?: string; error?: string }> {
  const validation = validateImageUploadMeta({
    name: file.name,
    type: file.type,
    size: file.size,
  });

  if (!validation.valid) {
    return { success: false, error: validation.error };
  }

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
    const filePath = `products/${Date.now()}-${validation.baseName}.${validation.extension}`;

    const { error: uploadError } = await supabase.storage
      .from("product-images")
      .upload(filePath, file, {
        cacheControl: "3600",
        contentType: file.type,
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
  } catch (err: unknown) {
    console.error("Storage upload error:", err);
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to upload image to Supabase Storage.",
    };
  }
}

