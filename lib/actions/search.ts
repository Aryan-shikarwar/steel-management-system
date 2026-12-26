"use server";

import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getCurrentStaffSession } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/permissions";
import { sanitizePostgrestSearch } from "@/lib/validations/schemas";

export interface GlobalSearchHit {
  id: string;
  group: "Products" | "Customers" | "Invoices" | "Quotations" | "Heat / Batches" | "Dispatches";
  title: string;
  subtitle: string;
  href: string;
}

/**
 * RBAC-filtered live cross-entity search for the Global Command Palette (⌘K).
 */
export async function globalCommandSearch(query: string): Promise<GlobalSearchHit[]> {
  const raw = query.trim();
  if (raw.length < 2 || !isSupabaseConfigured()) return [];

  const session = await getCurrentStaffSession();
  if (!session) return [];

  const safe = sanitizePostgrestSearch(raw);
  if (!safe) return [];

  const supabase = await createServerSupabaseClient();
  const hits: GlobalSearchHit[] = [];

  const tasks: Array<Promise<void>> = [];

  if (hasPermission(session.role, "canAccessInventory")) {
    tasks.push(
      (async () => {
        const { data } = await supabase
          .from("product_variants")
          .select("id, product_id, sku, variant_name")
          .or(`sku.ilike.%${safe}%,variant_name.ilike.%${safe}%`)
          .limit(4);
        const productIds = Array.from(new Set((data || []).map((r) => r.product_id)));
        const { data: prods } = productIds.length
          ? await supabase.from("products").select("id, name").in("id", productIds)
          : { data: [] as Array<{ id: string; name: string }> };
        const prodMap = new Map<string, string>();
        for (const p of prods || []) prodMap.set(p.id, p.name);
        for (const row of data || []) {
          const prodName = prodMap.get(row.product_id);
          hits.push({
            id: `sku-${row.id}`,
            group: "Products",
            title: `${row.sku} — ${prodName ?? "Product"}`,
            subtitle: row.variant_name,
            href: `/admin/inventory/products/${row.product_id}`,
          });
        }
      })()
    );
    tasks.push(
      (async () => {
        const { data } = await supabase
          .from("steel_batches")
          .select("id, batch_code, heat_number, material_grade")
          .or(`heat_number.ilike.%${safe}%,batch_code.ilike.%${safe}%`)
          .limit(4);
        for (const row of data || []) {
          hits.push({
            id: `batch-${row.id}`,
            group: "Heat / Batches",
            title: `Heat ${row.heat_number} (${row.batch_code})`,
            subtitle: row.material_grade,
            href: "/admin/traceability",
          });
        }
      })()
    );
    tasks.push(
      (async () => {
        const { data } = await supabase
          .from("dispatches")
          .select("id, dispatch_number, tracking_code, status")
          .or(`dispatch_number.ilike.%${safe}%,tracking_code.ilike.%${safe}%`)
          .limit(3);
        for (const row of data || []) {
          hits.push({
            id: `dsp-${row.id}`,
            group: "Dispatches",
            title: row.dispatch_number,
            subtitle: `${row.tracking_code} · ${row.status}`,
            href: "/admin/logistics",
          });
        }
      })()
    );
  }

  if (hasPermission(session.role, "canViewCustomers")) {
    tasks.push(
      (async () => {
        const { data } = await supabase
          .from("customers")
          .select("id, name, phone, gstin")
          .or(`name.ilike.%${safe}%,phone.ilike.%${safe}%,gstin.ilike.%${safe}%`)
          .limit(4);
        for (const row of data || []) {
          hits.push({
            id: `cust-${row.id}`,
            group: "Customers",
            title: row.name,
            subtitle: `${row.phone}${row.gstin ? ` · ${row.gstin}` : ""}`,
            href: "/admin/customers",
          });
        }
      })()
    );
  }

  if (hasPermission(session.role, "canAccessInvoicing")) {
    tasks.push(
      (async () => {
        const { data } = await supabase
          .from("invoices")
          .select("id, invoice_number, status, total_amount")
          .ilike("invoice_number", `%${safe}%`)
          .limit(4);
        for (const row of data || []) {
          hits.push({
            id: `inv-${row.id}`,
            group: "Invoices",
            title: row.invoice_number,
            subtitle: `${row.status} · ₹${Number(row.total_amount || 0).toLocaleString("en-IN")}`,
            href: `/admin/billing/${row.id}/print`,
          });
        }
      })()
    );
  }

  if (hasPermission(session.role, "canAccessQuotations")) {
    tasks.push(
      (async () => {
        const { data } = await supabase
          .from("quotations")
          .select("id, quotation_number, prospect_name, status")
          .or(`quotation_number.ilike.%${safe}%,prospect_name.ilike.%${safe}%`)
          .limit(4);
        for (const row of data || []) {
          hits.push({
            id: `qtn-${row.id}`,
            group: "Quotations",
            title: row.quotation_number,
            subtitle: `${row.prospect_name} · ${row.status}`,
            href: "/admin/quotations",
          });
        }
      })()
    );
  }

  await Promise.all(tasks);
  return hits.slice(0, 15);
}
