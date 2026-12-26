/**
 * SteelCore Industrial Systems — Supabase PostgreSQL Database Types
 * Generated & verified for enterprise ERP architecture.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type CanonicalUserRoleType =
  | "super_admin"
  | "owner"
  | "manager"
  | "accountant"
  | "inventory_manager"
  | "sales_executive"
  | "warehouse_staff"
  | "auditor";

export type LegacyUserRoleType = "admin" | "sales_staff" | "inventory_staff";

export type UserRoleType = CanonicalUserRoleType | LegacyUserRoleType;

export type MeasurementUnit = "piece" | "kg" | "meter" | "bundle" | "tonne";

export type StockMovementType =
  | "opening_stock"
  | "purchase_receipt"
  | "sales_deduction"
  | "customer_return"
  | "supplier_return"
  | "damaged_scrap"
  | "inventory_adjustment";

export type CustomerType =
  | "fabricator"
  | "builder_contractor"
  | "retail_walkin"
  | "institutional";

export type QuotationStatus =
  | "draft"
  | "submitted"
  | "priced"
  | "sent_to_customer"
  | "accepted"
  | "converted_to_invoice"
  | "rejected"
  | "expired";

export type InvoiceStatus = "draft" | "issued" | "partially_paid" | "paid" | "cancelled";

export type PaymentMode = "cash" | "upi" | "neft_rtgs" | "cheque" | "card";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          phone: string | null;
          department: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          phone?: string | null;
          department?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          phone?: string | null;
          department?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          id: string;
          user_id: string;
          role: UserRoleType;
          granted_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          role: UserRoleType;
          granted_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          role?: UserRoleType;
          granted_by?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      business_settings: {
        Row: {
          id: string;
          business_name: string;
          trade_name: string | null;
          gstin: string | null;
          pan: string | null;
          address_line1: string;
          address_line2: string | null;
          city: string;
          state: string;
          pincode: string;
          primary_phone: string | null;
          whatsapp_number: string | null;
          email: string | null;
          default_tax_rate: number | null;
          invoice_prefix: string;
          quotation_prefix: string;
          /** Migration 015 (additive) */
          min_margin_percent?: number;
          auto_notifications_enabled?: boolean;
          default_lead_time_days?: number;
          updated_by: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          business_name: string;
          trade_name?: string | null;
          gstin?: string | null;
          pan?: string | null;
          address_line1: string;
          address_line2?: string | null;
          city: string;
          state: string;
          pincode: string;
          primary_phone?: string | null;
          whatsapp_number?: string | null;
          email?: string | null;
          default_tax_rate?: number | null;
          invoice_prefix?: string;
          quotation_prefix?: string;
          min_margin_percent?: number;
          auto_notifications_enabled?: boolean;
          default_lead_time_days?: number;
          updated_by?: string | null;
          updated_at?: string;
        };
        Update: {
          id?: string;
          business_name?: string;
          trade_name?: string | null;
          gstin?: string | null;
          pan?: string | null;
          address_line1?: string;
          address_line2?: string | null;
          city?: string;
          state?: string;
          pincode?: string;
          primary_phone?: string | null;
          whatsapp_number?: string | null;
          email?: string | null;
          default_tax_rate?: number | null;
          invoice_prefix?: string;
          quotation_prefix?: string;
          min_margin_percent?: number;
          auto_notifications_enabled?: boolean;
          default_lead_time_days?: number;
          updated_by?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      product_categories: {
        Row: {
          id: string;
          slug: string;
          name: string;
          description: string | null;
          image_url: string | null;
          display_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          description?: string | null;
          image_url?: string | null;
          display_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          name?: string;
          description?: string | null;
          image_url?: string | null;
          display_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      products: {
        Row: {
          id: string;
          category_id: string;
          slug: string;
          name: string;
          short_description: string | null;
          description: string | null;
          brand: string | null;
          grade: string;
          material: string;
          standard_code: string | null;
          hsn_code: string | null;
          tax_rate: number | null;
          /** Migration 005 */
          reorder_threshold: number | null;
          is_active: boolean;
          is_featured: boolean;
          image_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          category_id: string;
          slug: string;
          name: string;
          short_description?: string | null;
          description?: string | null;
          brand?: string | null;
          grade: string;
          material: string;
          standard_code?: string | null;
          hsn_code?: string | null;
          tax_rate?: number | null;
          reorder_threshold?: number | null;
          is_active?: boolean;
          is_featured?: boolean;
          image_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          category_id?: string;
          slug?: string;
          name?: string;
          short_description?: string | null;
          description?: string | null;
          brand?: string | null;
          grade?: string;
          material?: string;
          standard_code?: string | null;
          hsn_code?: string | null;
          tax_rate?: number | null;
          reorder_threshold?: number | null;
          is_active?: boolean;
          is_featured?: boolean;
          image_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      product_variants: {
        Row: {
          id: string;
          product_id: string;
          sku: string;
          variant_name: string;
          dimension_text: string;
          thickness_mm: number | null;
          length_meters: number | null;
          weight_kg_per_meter: number | null;
          primary_unit: MeasurementUnit;
          secondary_unit: MeasurementUnit | null;
          conversion_factor: number | null;
          min_reorder_level: number | null;
          purchase_cost: number | null;
          selling_price: number | null;
          grade: string | null;
          /** Migration 015 (additive) */
          barcode_value?: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          sku: string;
          variant_name: string;
          dimension_text: string;
          thickness_mm?: number | null;
          length_meters?: number | null;
          weight_kg_per_meter?: number | null;
          primary_unit: MeasurementUnit;
          secondary_unit?: MeasurementUnit | null;
          conversion_factor?: number | null;
          min_reorder_level?: number | null;
          purchase_cost?: number | null;
          selling_price?: number | null;
          grade?: string | null;
          barcode_value?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          sku?: string;
          variant_name?: string;
          dimension_text?: string;
          thickness_mm?: number | null;
          length_meters?: number | null;
          weight_kg_per_meter?: number | null;
          primary_unit?: MeasurementUnit;
          secondary_unit?: MeasurementUnit | null;
          conversion_factor?: number | null;
          min_reorder_level?: number | null;
          purchase_cost?: number | null;
          selling_price?: number | null;
          grade?: string | null;
          barcode_value?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      stock_locations: {
        Row: {
          id: string;
          code: string;
          name: string;
          location_type: string;
          description: string | null;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          name: string;
          location_type: string;
          description?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          code?: string;
          name?: string;
          location_type?: string;
          description?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      stock_movements: {
        Row: {
          id: string;
          variant_id: string;
          location_id: string;
          movement_type: StockMovementType;
          quantity: number;
          unit: MeasurementUnit;
          reference_doc_type: string;
          reference_doc_id: string | null;
          reason: string;
          recorded_by: string | null;
          /** Migration 014 (additive) */
          bin_id?: string | null;
          idempotency_key?: string | null;
          theoretical_weight_kg?: number | null;
          actual_weight_kg?: number | null;
          /** Migration 015 (additive) */
          batch_id?: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          variant_id: string;
          location_id: string;
          movement_type: StockMovementType;
          quantity: number;
          unit: MeasurementUnit;
          reference_doc_type: string;
          reference_doc_id?: string | null;
          reason: string;
          recorded_by?: string | null;
          bin_id?: string | null;
          idempotency_key?: string | null;
          theoretical_weight_kg?: number | null;
          actual_weight_kg?: number | null;
          batch_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          variant_id?: string;
          location_id?: string;
          movement_type?: StockMovementType;
          quantity?: number;
          unit?: MeasurementUnit;
          reference_doc_type?: string;
          reference_doc_id?: string | null;
          reason?: string;
          recorded_by?: string | null;
          bin_id?: string | null;
          idempotency_key?: string | null;
          theoretical_weight_kg?: number | null;
          actual_weight_kg?: number | null;
          batch_id?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      customers: {
        Row: {
          id: string;
          name: string;
          company_name: string | null;
          customer_type: CustomerType;
          phone: string;
          whatsapp: string | null;
          email: string | null;
          gstin: string | null;
          pan: string | null;
          billing_address: string | null;
          shipping_address: string | null;
          credit_limit: number | null;
          credit_days: number | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          company_name?: string | null;
          customer_type?: CustomerType;
          phone: string;
          whatsapp?: string | null;
          email?: string | null;
          gstin?: string | null;
          pan?: string | null;
          billing_address?: string | null;
          shipping_address?: string | null;
          credit_limit?: number | null;
          credit_days?: number | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          company_name?: string | null;
          customer_type?: CustomerType;
          phone?: string;
          whatsapp?: string | null;
          email?: string | null;
          gstin?: string | null;
          pan?: string | null;
          billing_address?: string | null;
          shipping_address?: string | null;
          credit_limit?: number | null;
          credit_days?: number | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      suppliers: {
        Row: {
          id: string;
          name: string;
          contact_person: string | null;
          phone: string;
          email: string | null;
          gstin: string | null;
          address: string | null;
          materials_supplied: string[] | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          contact_person?: string | null;
          phone: string;
          email?: string | null;
          gstin?: string | null;
          address?: string | null;
          materials_supplied?: string[] | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          contact_person?: string | null;
          phone?: string;
          email?: string | null;
          gstin?: string | null;
          address?: string | null;
          materials_supplied?: string[] | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      purchases: {
        Row: {
          id: string;
          purchase_number: string;
          supplier_id: string;
          invoice_date: string;
          status: string;
          total_amount: number;
          tax_amount: number;
          notes: string | null;
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          purchase_number: string;
          supplier_id: string;
          invoice_date: string;
          status?: string;
          total_amount?: number;
          tax_amount?: number;
          notes?: string | null;
          created_by: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          purchase_number?: string;
          supplier_id?: string;
          invoice_date?: string;
          status?: string;
          total_amount?: number;
          tax_amount?: number;
          notes?: string | null;
          created_by?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      purchase_items: {
        Row: {
          id: string;
          purchase_id: string;
          variant_id: string;
          ordered_qty: number;
          received_qty: number;
          unit: MeasurementUnit;
          unit_price: number;
          tax_rate: number;
          total_price: number;
        };
        Insert: {
          id?: string;
          purchase_id: string;
          variant_id: string;
          ordered_qty: number;
          received_qty?: number;
          unit: MeasurementUnit;
          unit_price: number;
          tax_rate?: number;
          total_price: number;
        };
        Update: {
          id?: string;
          purchase_id?: string;
          variant_id?: string;
          ordered_qty?: number;
          received_qty?: number;
          unit?: MeasurementUnit;
          unit_price?: number;
          tax_rate?: number;
          total_price?: number;
        };
        Relationships: [];
      };
      quotations: {
        Row: {
          id: string;
          quotation_number: string;
          customer_id: string | null;
          prospect_name: string;
          prospect_phone: string;
          prospect_email: string | null;
          company_name: string | null;
          status: QuotationStatus;
          subtotal: number;
          customer_expected_total?: number | null;
          agreed_total?: number | null;
          tax_amount: number;
          total_amount: number;
          validity_days: number;
          delivery_location: string | null;
          source: string;
          notes: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          quotation_number: string;
          customer_id?: string | null;
          prospect_name: string;
          prospect_phone: string;
          prospect_email?: string | null;
          company_name?: string | null;
          status?: QuotationStatus;
          subtotal?: number;
          customer_expected_total?: number | null;
          agreed_total?: number | null;
          tax_amount?: number;
          total_amount?: number;
          validity_days?: number;
          delivery_location?: string | null;
          source?: string;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          quotation_number?: string;
          customer_id?: string | null;
          prospect_name?: string;
          prospect_phone?: string;
          prospect_email?: string | null;
          company_name?: string | null;
          status?: QuotationStatus;
          subtotal?: number;
          customer_expected_total?: number | null;
          agreed_total?: number | null;
          tax_amount?: number;
          total_amount?: number;
          validity_days?: number;
          delivery_location?: string | null;
          source?: string;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      quotation_items: {
        Row: {
          id: string;
          quotation_id: string;
          variant_id: string | null;
          custom_item_name: string;
          quantity: number;
          unit: MeasurementUnit;
          unit_price: number;
          customer_expected_price?: number | null;
          agreed_price?: number | null;
          tax_rate: number;
          total_price: number;
        };
        Insert: {
          id?: string;
          quotation_id: string;
          variant_id?: string | null;
          custom_item_name: string;
          quantity: number;
          unit: MeasurementUnit;
          unit_price: number;
          customer_expected_price?: number | null;
          agreed_price?: number | null;
          tax_rate?: number;
          total_price: number;
        };
        Update: {
          id?: string;
          quotation_id?: string;
          variant_id?: string | null;
          custom_item_name?: string;
          quantity?: number;
          unit?: MeasurementUnit;
          unit_price?: number;
          customer_expected_price?: number | null;
          agreed_price?: number | null;
          tax_rate?: number;
          total_price?: number;
        };
        Relationships: [];
      };
      invoices: {
        Row: {
          id: string;
          invoice_number: string;
          customer_id: string;
          quotation_id: string | null;
          issue_date: string;
          due_date: string;
          status: InvoiceStatus;
          subtotal: number;
          customer_expected_total: number | null;
          counter_offer_total: number | null;
          agreed_total: number | null;
          negotiation_notes: string | null;
          discount_type: "none" | "percentage" | "fixed" | null;
          discount_value: number | null;
          discount_amount: number | null;
          discount_reason: string | null;
          discount_approved_by: string | null;
          taxable_amount: number | null;
          cgst_amount: number | null;
          sgst_amount: number | null;
          igst_amount: number | null;
          tax_amount: number;
          total_amount: number;
          paid_amount: number;
          balance_amount: number;
          /** Migration 014 (additive) */
          round_off?: number;
          eway_bill_number: string | null;
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          invoice_number: string;
          customer_id: string;
          quotation_id?: string | null;
          issue_date: string;
          due_date: string;
          status?: InvoiceStatus;
          subtotal?: number;
          customer_expected_total?: number | null;
          counter_offer_total?: number | null;
          agreed_total?: number | null;
          negotiation_notes?: string | null;
          discount_type?: "none" | "percentage" | "fixed" | null;
          discount_value?: number | null;
          discount_amount?: number | null;
          discount_reason?: string | null;
          discount_approved_by?: string | null;
          taxable_amount?: number | null;
          cgst_amount?: number | null;
          sgst_amount?: number | null;
          igst_amount?: number | null;
          tax_amount?: number;
          total_amount?: number;
          paid_amount?: number;
          balance_amount?: number;
          round_off?: number;
          eway_bill_number?: string | null;
          created_by: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          invoice_number?: string;
          customer_id?: string;
          quotation_id?: string | null;
          issue_date?: string;
          due_date?: string;
          status?: InvoiceStatus;
          subtotal?: number;
          customer_expected_total?: number | null;
          counter_offer_total?: number | null;
          agreed_total?: number | null;
          negotiation_notes?: string | null;
          discount_type?: "none" | "percentage" | "fixed" | null;
          discount_value?: number | null;
          discount_amount?: number | null;
          discount_reason?: string | null;
          discount_approved_by?: string | null;
          taxable_amount?: number | null;
          cgst_amount?: number | null;
          sgst_amount?: number | null;
          igst_amount?: number | null;
          tax_amount?: number;
          total_amount?: number;
          paid_amount?: number;
          balance_amount?: number;
          round_off?: number;
          eway_bill_number?: string | null;
          created_by?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      invoice_items: {
        Row: {
          id: string;
          invoice_id: string;
          variant_id: string;
          description: string;
          quantity: number;
          unit: MeasurementUnit;
          standard_price: number | null;
          customer_expected_price: number | null;
          counter_offer_price: number | null;
          negotiated_price: number | null;
          unit_price: number;
          tax_rate: number;
          discount_amount: number | null;
          total_price: number;
          /** Migration 015 (additive) */
          batch_id?: string | null;
        };
        Insert: {
          id?: string;
          invoice_id: string;
          variant_id: string;
          description: string;
          quantity: number;
          unit: MeasurementUnit;
          standard_price?: number | null;
          customer_expected_price?: number | null;
          counter_offer_price?: number | null;
          negotiated_price?: number | null;
          unit_price: number;
          tax_rate?: number;
          discount_amount?: number | null;
          total_price: number;
          batch_id?: string | null;
        };
        Update: {
          id?: string;
          invoice_id?: string;
          variant_id?: string;
          description?: string;
          quantity?: number;
          unit?: MeasurementUnit;
          standard_price?: number | null;
          customer_expected_price?: number | null;
          counter_offer_price?: number | null;
          negotiated_price?: number | null;
          unit_price?: number;
          tax_rate?: number;
          discount_amount?: number | null;
          total_price?: number;
          batch_id?: string | null;
        };
        Relationships: [];
      };
      payments: {
        Row: {
          id: string;
          invoice_id: string;
          customer_id: string;
          payment_date: string;
          amount: number;
          payment_mode: PaymentMode;
          reference_number: string | null;
          notes: string | null;
          recorded_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          invoice_id: string;
          customer_id: string;
          payment_date: string;
          amount: number;
          payment_mode: PaymentMode;
          reference_number?: string | null;
          notes?: string | null;
          recorded_by: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          invoice_id?: string;
          customer_id?: string;
          payment_date?: string;
          amount?: number;
          payment_mode?: PaymentMode;
          reference_number?: string | null;
          notes?: string | null;
          recorded_by?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      audit_logs: {
        Row: {
          id: string;
          user_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          ip_address: string | null;
          user_agent: string | null;
          details: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          action: string;
          entity_type: string;
          entity_id?: string | null;
          ip_address?: string | null;
          user_agent?: string | null;
          details?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          action?: string;
          entity_type?: string;
          entity_id?: string | null;
          ip_address?: string | null;
          user_agent?: string | null;
          details?: Json | null;
          created_at?: string;
        };
        Relationships: [];
      };
      whatsapp_logs: {
        Row: {
          id: string;
          invoice_id: string | null;
          customer_id: string | null;
          phone_number: string;
          message_type: string;
          template_name: string;
          status: string;
          meta_message_id: string | null;
          error_message: string | null;
          payload: Json | null;
          sent_by: string | null;
          sent_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          invoice_id?: string | null;
          customer_id?: string | null;
          phone_number: string;
          message_type: string;
          template_name: string;
          status?: string;
          meta_message_id?: string | null;
          error_message?: string | null;
          payload?: Json | null;
          sent_by?: string | null;
          sent_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          invoice_id?: string | null;
          customer_id?: string | null;
          phone_number?: string;
          message_type?: string;
          template_name?: string;
          status?: string;
          meta_message_id?: string | null;
          error_message?: string | null;
          payload?: Json | null;
          sent_by?: string | null;
          sent_at?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      backup_logs: {
        Row: {
          id: string;
          backup_type: string;
          status: string;
          size_bytes: number | null;
          destination: string | null;
          backup_reference: string | null;
          notes: string | null;
          checksum_sha256?: string | null;
          encryption_algorithm?: string | null;
          verified?: boolean;
          verification_notes?: string | null;
          restoration_tested_at?: string | null;
          record_counts?: Json | null;
          completed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          backup_type: string;
          status: string;
          size_bytes?: number | null;
          destination?: string | null;
          backup_reference?: string | null;
          notes?: string | null;
          checksum_sha256?: string | null;
          encryption_algorithm?: string | null;
          verified?: boolean;
          verification_notes?: string | null;
          restoration_tested_at?: string | null;
          record_counts?: Json | null;
          completed_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          backup_type?: string;
          status?: string;
          size_bytes?: number | null;
          destination?: string | null;
          backup_reference?: string | null;
          notes?: string | null;
          checksum_sha256?: string | null;
          encryption_algorithm?: string | null;
          verified?: boolean;
          verification_notes?: string | null;
          restoration_tested_at?: string | null;
          record_counts?: Json | null;
          completed_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      backup_execution_locks: {
        Row: {
          id: string;
          is_running: boolean;
          locked_at: string | null;
          locked_by: string | null;
          last_heartbeat: string;
        };
        Insert: {
          id?: string;
          is_running?: boolean;
          locked_at?: string | null;
          locked_by?: string | null;
          last_heartbeat?: string;
        };
        Update: {
          id?: string;
          is_running?: boolean;
          locked_at?: string | null;
          locked_by?: string | null;
          last_heartbeat?: string;
        };
        Relationships: [];
      };
      backup_alerts: {
        Row: {
          id: string;
          alert_type: string;
          severity: string;
          message: string;
          details: Json | null;
          resolved: boolean;
          resolved_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          alert_type: string;
          severity?: string;
          message: string;
          details?: Json | null;
          resolved?: boolean;
          resolved_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          alert_type?: string;
          severity?: string;
          message?: string;
          details?: Json | null;
          resolved?: boolean;
          resolved_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      invoice_item_allocations: {
        Row: {
          id: string;
          invoice_id: string;
          invoice_item_id: string | null;
          variant_id: string;
          location_id: string;
          allocated_quantity: number;
          unit: MeasurementUnit;
          status: "reserved" | "allocated" | "dispatched" | "released";
          stock_movement_id: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          invoice_id: string;
          invoice_item_id?: string | null;
          variant_id: string;
          location_id: string;
          allocated_quantity: number;
          unit: MeasurementUnit;
          status?: "reserved" | "allocated" | "dispatched" | "released";
          stock_movement_id?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          invoice_id?: string;
          invoice_item_id?: string | null;
          variant_id?: string;
          location_id?: string;
          allocated_quantity?: number;
          unit?: MeasurementUnit;
          status?: "reserved" | "allocated" | "dispatched" | "released";
          stock_movement_id?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      // =======================================================================
      // Migrations 015–016 Additive Tables (exact SQL column alignment)
      // Pending staging/production migration apply & `supabase gen types` regen
      // =======================================================================
      weight_calculations: {
        Row: {
          id: string;
          title: string;
          reference_code: string | null;
          material_grade: string;
          density_kg_per_m3: number;
          lines_json: Json;
          total_theoretical_weight_kg: number;
          total_surface_area_m2: number;
          estimated_wastage_percent: number;
          estimated_steel_cost: number | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          reference_code?: string | null;
          material_grade: string;
          density_kg_per_m3: number;
          lines_json?: Json;
          total_theoretical_weight_kg: number;
          total_surface_area_m2?: number;
          estimated_wastage_percent?: number;
          estimated_steel_cost?: number | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          reference_code?: string | null;
          material_grade?: string;
          density_kg_per_m3?: number;
          lines_json?: Json;
          total_theoretical_weight_kg?: number;
          total_surface_area_m2?: number;
          estimated_wastage_percent?: number;
          estimated_steel_cost?: number | null;
          created_by?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      steel_batches: {
        Row: {
          id: string;
          batch_code: string;
          heat_number: string;
          barcode_value: string | null;
          variant_id: string;
          location_id: string;
          bin_id: string | null;
          supplier_id: string | null;
          purchase_id: string | null;
          mill_name: string;
          material_grade: string;
          received_date: string;
          initial_weight_kg: number;
          remaining_weight_kg: number;
          theoretical_weight_kg: number | null;
          actual_weight_kg: number | null;
          quantity_pieces: number | null;
          chemical_composition: Json;
          mechanical_properties: Json;
          status: "quarantined" | "approved" | "hold" | "depleted";
          notes: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          batch_code: string;
          heat_number: string;
          barcode_value?: string | null;
          variant_id: string;
          location_id: string;
          bin_id?: string | null;
          supplier_id?: string | null;
          purchase_id?: string | null;
          mill_name: string;
          material_grade: string;
          received_date?: string;
          initial_weight_kg: number;
          remaining_weight_kg: number;
          theoretical_weight_kg?: number | null;
          actual_weight_kg?: number | null;
          quantity_pieces?: number | null;
          chemical_composition?: Json;
          mechanical_properties?: Json;
          status?: "quarantined" | "approved" | "hold" | "depleted";
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          batch_code?: string;
          heat_number?: string;
          barcode_value?: string | null;
          variant_id?: string;
          location_id?: string;
          bin_id?: string | null;
          supplier_id?: string | null;
          purchase_id?: string | null;
          mill_name?: string;
          material_grade?: string;
          received_date?: string;
          initial_weight_kg?: number;
          remaining_weight_kg?: number;
          theoretical_weight_kg?: number | null;
          actual_weight_kg?: number | null;
          quantity_pieces?: number | null;
          chemical_composition?: Json;
          mechanical_properties?: Json;
          status?: "quarantined" | "approved" | "hold" | "depleted";
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      mill_test_certificates: {
        Row: {
          id: string;
          certificate_number: string;
          heat_number: string;
          batch_id: string | null;
          supplier_id: string | null;
          purchase_id: string | null;
          mill_name: string;
          standard_spec: string;
          issue_date: string;
          file_path: string | null;
          file_sha256: string | null;
          chemical_summary: Json;
          mechanical_summary: Json;
          verification_status: "pending" | "verified" | "rejected";
          verified_by: string | null;
          verified_at: string | null;
          verification_notes: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          certificate_number: string;
          heat_number: string;
          batch_id?: string | null;
          supplier_id?: string | null;
          purchase_id?: string | null;
          mill_name: string;
          standard_spec: string;
          issue_date: string;
          file_path?: string | null;
          file_sha256?: string | null;
          chemical_summary?: Json;
          mechanical_summary?: Json;
          verification_status?: "pending" | "verified" | "rejected";
          verified_by?: string | null;
          verified_at?: string | null;
          verification_notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          certificate_number?: string;
          heat_number?: string;
          batch_id?: string | null;
          supplier_id?: string | null;
          purchase_id?: string | null;
          mill_name?: string;
          standard_spec?: string;
          issue_date?: string;
          file_path?: string | null;
          file_sha256?: string | null;
          chemical_summary?: Json;
          mechanical_summary?: Json;
          verification_status?: "pending" | "verified" | "rejected";
          verified_by?: string | null;
          verified_at?: string | null;
          verification_notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      approval_requests: {
        Row: {
          id: string;
          request_type:
            | "discount_approval"
            | "margin_exception"
            | "large_stock_adjustment"
            | "negative_stock_override"
            | "po_approval"
            | "credit_limit_override"
            | "boq_conversion"
            | "mtc_verification";
          entity_type: string;
          entity_id: string;
          title: string;
          reason: string;
          payload: Json;
          status: "pending" | "approved" | "rejected" | "cancelled";
          requester_id: string | null;
          approver_id: string | null;
          decision_notes: string | null;
          decided_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          request_type:
            | "discount_approval"
            | "margin_exception"
            | "large_stock_adjustment"
            | "negative_stock_override"
            | "po_approval"
            | "credit_limit_override"
            | "boq_conversion"
            | "mtc_verification";
          entity_type: string;
          entity_id: string;
          title: string;
          reason: string;
          payload?: Json;
          status?: "pending" | "approved" | "rejected" | "cancelled";
          requester_id?: string | null;
          approver_id?: string | null;
          decision_notes?: string | null;
          decided_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          request_type?:
            | "discount_approval"
            | "margin_exception"
            | "large_stock_adjustment"
            | "negative_stock_override"
            | "po_approval"
            | "credit_limit_override"
            | "boq_conversion"
            | "mtc_verification";
          entity_type?: string;
          entity_id?: string;
          title?: string;
          reason?: string;
          payload?: Json;
          status?: "pending" | "approved" | "rejected" | "cancelled";
          requester_id?: string | null;
          approver_id?: string | null;
          decision_notes?: string | null;
          decided_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      boq_uploads: {
        Row: {
          id: string;
          reference_number: string;
          customer_id: string | null;
          project_name: string;
          file_name: string;
          source_format: "csv" | "tsv" | "text";
          raw_preview: string;
          file_sha256: string;
          status: "awaiting_verification" | "verified" | "converted" | "rejected";
          parsed_line_count: number;
          total_estimated_weight_kg: number;
          verified_by: string | null;
          verified_at: string | null;
          verification_notes: string | null;
          converted_quotation_id: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          reference_number: string;
          customer_id?: string | null;
          project_name: string;
          file_name: string;
          source_format: "csv" | "tsv" | "text";
          raw_preview: string;
          file_sha256: string;
          status?: "awaiting_verification" | "verified" | "converted" | "rejected";
          parsed_line_count?: number;
          total_estimated_weight_kg?: number;
          verified_by?: string | null;
          verified_at?: string | null;
          verification_notes?: string | null;
          converted_quotation_id?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          reference_number?: string;
          customer_id?: string | null;
          project_name?: string;
          file_name?: string;
          source_format?: "csv" | "tsv" | "text";
          raw_preview?: string;
          file_sha256?: string;
          status?: "awaiting_verification" | "verified" | "converted" | "rejected";
          parsed_line_count?: number;
          total_estimated_weight_kg?: number;
          verified_by?: string | null;
          verified_at?: string | null;
          verification_notes?: string | null;
          converted_quotation_id?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      boq_extracted_lines: {
        Row: {
          id: string;
          boq_upload_id: string;
          line_number: number;
          raw_text: string;
          section_type: string;
          material_grade: string | null;
          dimensions_text: string | null;
          quantity: number;
          unit: string;
          estimated_weight_kg: number | null;
          matched_variant_id: string | null;
          confidence_score: number;
          human_verified: boolean;
          reviewer_notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          boq_upload_id: string;
          line_number: number;
          raw_text: string;
          section_type: string;
          material_grade?: string | null;
          dimensions_text?: string | null;
          quantity: number;
          unit: string;
          estimated_weight_kg?: number | null;
          matched_variant_id?: string | null;
          confidence_score?: number;
          human_verified?: boolean;
          reviewer_notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          boq_upload_id?: string;
          line_number?: number;
          raw_text?: string;
          section_type?: string;
          material_grade?: string | null;
          dimensions_text?: string | null;
          quantity?: number;
          unit?: string;
          estimated_weight_kg?: number | null;
          matched_variant_id?: string | null;
          confidence_score?: number;
          human_verified?: boolean;
          reviewer_notes?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      dispatches: {
        Row: {
          id: string;
          dispatch_number: string;
          tracking_code: string;
          invoice_id: string | null;
          customer_id: string | null;
          vehicle_id: string;
          origin_location_id: string | null;
          destination_address: string;
          eway_bill_number: string | null;
          total_weight_kg: number;
          delivered_weight_kg: number | null;
          status:
            | "draft"
            | "loading"
            | "dispatched"
            | "in_transit"
            | "delivered"
            | "returned"
            | "cancelled";
          scheduled_dispatch_at: string | null;
          dispatched_at: string | null;
          delivered_at: string | null;
          receiver_name: string | null;
          receiver_phone: string | null;
          pod_reference: string | null;
          notes: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          dispatch_number: string;
          tracking_code: string;
          invoice_id?: string | null;
          customer_id?: string | null;
          vehicle_id: string;
          origin_location_id?: string | null;
          destination_address: string;
          eway_bill_number?: string | null;
          total_weight_kg: number;
          delivered_weight_kg?: number | null;
          status?:
            | "draft"
            | "loading"
            | "dispatched"
            | "in_transit"
            | "delivered"
            | "returned"
            | "cancelled";
          scheduled_dispatch_at?: string | null;
          dispatched_at?: string | null;
          delivered_at?: string | null;
          receiver_name?: string | null;
          receiver_phone?: string | null;
          pod_reference?: string | null;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          dispatch_number?: string;
          tracking_code?: string;
          invoice_id?: string | null;
          customer_id?: string | null;
          vehicle_id?: string;
          origin_location_id?: string | null;
          destination_address?: string;
          eway_bill_number?: string | null;
          total_weight_kg?: number;
          delivered_weight_kg?: number | null;
          status?:
            | "draft"
            | "loading"
            | "dispatched"
            | "in_transit"
            | "delivered"
            | "returned"
            | "cancelled";
          scheduled_dispatch_at?: string | null;
          dispatched_at?: string | null;
          delivered_at?: string | null;
          receiver_name?: string | null;
          receiver_phone?: string | null;
          pod_reference?: string | null;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      customer_accounts: {
        Row: {
          id: string;
          user_id: string;
          customer_id: string;
          email: string;
          is_active: boolean;
          last_login_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          customer_id: string;
          email: string;
          is_active?: boolean;
          last_login_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          customer_id?: string;
          email?: string;
          is_active?: boolean;
          last_login_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      customer_addresses: {
        Row: {
          id: string;
          customer_id: string;
          label: string;
          recipient_name: string;
          phone: string;
          address_line1: string;
          address_line2: string | null;
          city: string;
          state: string;
          pincode: string;
          is_default: boolean;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          customer_id: string;
          label: string;
          recipient_name: string;
          phone: string;
          address_line1: string;
          address_line2?: string | null;
          city: string;
          state: string;
          pincode: string;
          is_default?: boolean;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          customer_id?: string;
          label?: string;
          recipient_name?: string;
          phone?: string;
          address_line1?: string;
          address_line2?: string | null;
          city?: string;
          state?: string;
          pincode?: string;
          is_default?: boolean;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      customer_orders: {
        Row: {
          id: string;
          order_number: string;
          customer_id: string;
          delivery_address_id: string | null;
          delivery_address_snapshot: string;
          status:
            | "pending_review"
            | "confirmed"
            | "processing"
            | "dispatched"
            | "delivered"
            | "cancelled";
          /** Migration 017 (additive) */
          fulfilment_state?:
            | "CONFIRMED"
            | "RESERVED"
            | "PICKING"
            | "READY_FOR_LOADING"
            | "LOADED"
            | "DISPATCHED"
            | "DELIVERED"
            | "CANCELLED";
          fulfilment_updated_at?: string | null;
          subtotal: number;
          tax_amount: number;
          total_amount: number;
          customer_notes: string | null;
          idempotency_key: string | null;
          linked_invoice_id: string | null;
          linked_dispatch_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          order_number: string;
          customer_id: string;
          delivery_address_id?: string | null;
          delivery_address_snapshot: string;
          status?:
            | "pending_review"
            | "confirmed"
            | "processing"
            | "dispatched"
            | "delivered"
            | "cancelled";
          fulfilment_state?:
            | "CONFIRMED"
            | "RESERVED"
            | "PICKING"
            | "READY_FOR_LOADING"
            | "LOADED"
            | "DISPATCHED"
            | "DELIVERED"
            | "CANCELLED";
          fulfilment_updated_at?: string | null;
          subtotal?: number;
          tax_amount?: number;
          total_amount?: number;
          customer_notes?: string | null;
          idempotency_key?: string | null;
          linked_invoice_id?: string | null;
          linked_dispatch_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          order_number?: string;
          customer_id?: string;
          delivery_address_id?: string | null;
          delivery_address_snapshot?: string;
          status?:
            | "pending_review"
            | "confirmed"
            | "processing"
            | "dispatched"
            | "delivered"
            | "cancelled";
          fulfilment_state?:
            | "CONFIRMED"
            | "RESERVED"
            | "PICKING"
            | "READY_FOR_LOADING"
            | "LOADED"
            | "DISPATCHED"
            | "DELIVERED"
            | "CANCELLED";
          fulfilment_updated_at?: string | null;
          subtotal?: number;
          tax_amount?: number;
          total_amount?: number;
          customer_notes?: string | null;
          idempotency_key?: string | null;
          linked_invoice_id?: string | null;
          linked_dispatch_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      customer_order_items: {
        Row: {
          id: string;
          order_id: string;
          variant_id: string | null;
          sku: string;
          item_name: string;
          quantity: number;
          unit: string;
          unit_price: number;
          tax_rate: number;
          line_total: number;
        };
        Insert: {
          id?: string;
          order_id: string;
          variant_id?: string | null;
          sku: string;
          item_name: string;
          quantity: number;
          unit: string;
          unit_price: number;
          tax_rate?: number;
          line_total: number;
        };
        Update: {
          id?: string;
          order_id?: string;
          variant_id?: string | null;
          sku?: string;
          item_name?: string;
          quantity?: number;
          unit?: string;
          unit_price?: number;
          tax_rate?: number;
          line_total?: number;
        };
        Relationships: [];
      };
      credit_notes: {
        Row: {
          id: string;
          credit_note_number: string;
          invoice_id: string;
          customer_id: string;
          issue_date: string;
          status: "draft" | "issued" | "void";
          reason: string;
          subtotal: number;
          cgst_amount: number;
          sgst_amount: number;
          igst_amount: number;
          tax_amount: number;
          total_amount: number;
          idempotency_key: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          credit_note_number: string;
          invoice_id: string;
          customer_id: string;
          issue_date?: string;
          status?: "draft" | "issued" | "void";
          reason: string;
          subtotal: number;
          cgst_amount?: number;
          sgst_amount?: number;
          igst_amount?: number;
          tax_amount: number;
          total_amount: number;
          idempotency_key?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          credit_note_number?: string;
          invoice_id?: string;
          customer_id?: string;
          issue_date?: string;
          status?: "draft" | "issued" | "void";
          reason?: string;
          subtotal?: number;
          cgst_amount?: number;
          sgst_amount?: number;
          igst_amount?: number;
          tax_amount?: number;
          total_amount?: number;
          idempotency_key?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      customer_support_tickets: {
        Row: {
          id: string;
          ticket_number: string;
          customer_id: string;
          category:
            | "general"
            | "order_issue"
            | "delivery"
            | "billing"
            | "quality_mtc"
            | "returns";
          subject: string;
          message: string;
          reference_number: string | null;
          priority: "low" | "normal" | "high" | "urgent";
          status: "open" | "in_progress" | "resolved" | "closed";
          staff_response: string | null;
          resolved_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          ticket_number: string;
          customer_id: string;
          category:
            | "general"
            | "order_issue"
            | "delivery"
            | "billing"
            | "quality_mtc"
            | "returns";
          subject: string;
          message: string;
          reference_number?: string | null;
          priority?: "low" | "normal" | "high" | "urgent";
          status?: "open" | "in_progress" | "resolved" | "closed";
          staff_response?: string | null;
          resolved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          ticket_number?: string;
          customer_id?: string;
          category?:
            | "general"
            | "order_issue"
            | "delivery"
            | "billing"
            | "quality_mtc"
            | "returns";
          subject?: string;
          message?: string;
          reference_number?: string | null;
          priority?: "low" | "normal" | "high" | "urgent";
          status?: "open" | "in_progress" | "resolved" | "closed";
          staff_response?: string | null;
          resolved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      v_warehouse_stock_summary: {
        Row: {
          variant_id: string | null;
          product_id: string | null;
          product_name: string | null;
          sku: string | null;
          variant_name: string | null;
          unit: MeasurementUnit | null;
          location_id: string | null;
          location_code: string | null;
          location_name: string | null;
          physical_stock: number | null;
          reserved_stock: number | null;
          available_stock: number | null;
        };
        Relationships: [];
      };
      v_inventory_stock_balances: {
        Row: {
          variant_id: string;
          product_id: string;
          category_id: string;
          category_name: string;
          category_slug: string;
          product_name: string;
          product_slug: string;
          sku: string;
          variant_name: string;
          dimension_text: string;
          thickness_mm: number | null;
          weight_kg_per_meter: number | null;
          unit: MeasurementUnit;
          min_stock_alert: number | null;
          location_id: string;
          location_code: string;
          location_name: string;
          current_stock: number;
          stock_status: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";
          last_movement_at: string | null;
          total_movement_entries: number;
        };
        Relationships: [];
      };
      v_invoice_financial_reconciliation: {
        Row: {
          invoice_id: string;
          invoice_number: string;
          status: InvoiceStatus;
          total_amount: number;
          stored_paid_amount: number;
          ledger_payments_total: number;
          ledger_credit_notes_total: number;
          stored_balance_amount: number;
          computed_balance_amount: number;
          is_reconciled: boolean;
        };
        Relationships: [];
      };
      v_stock_movement_reconciliation: {
        Row: {
          variant_id: string;
          location_id: string;
          total_inward_qty: number;
          total_outward_qty: number;
          net_balance_qty: number;
          sum_theoretical_weight_kg: number;
          sum_actual_weight_kg: number;
          movement_count: number;
        };
        Relationships: [];
      };
    };
    Functions: {
      get_database_size: {
        Args: Record<string, never>;
        Returns: number;
      };
      get_table_sizes: {
        Args: Record<string, never>;
        Returns: { table_name: string; size_bytes: number }[];
      };
      is_active_staff: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      is_owner: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      current_user_role: {
        Args: Record<string, never>;
        Returns: UserRoleType;
      };
          is_owner_or_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      rpc_record_stock_movement: {
        Args: {
          p_variant_id: string;
          p_location_id: string;
          p_movement_type: StockMovementType;
          p_quantity: number;
          p_unit: MeasurementUnit;
          p_reason: string;
          p_reference_doc_type?: string;
          p_reference_doc_id?: string | null;
          p_bin_id?: string | null;
          p_idempotency_key?: string | null;
          p_theoretical_weight_kg?: number | null;
          p_actual_weight_kg?: number | null;
          p_allow_negative_override?: boolean;
        };
        Returns: string;
      };
      rpc_transfer_stock: {
        Args: {
          p_variant_id: string;
          p_source_location_id: string;
          p_dest_location_id: string;
          p_quantity: number;
          p_unit: MeasurementUnit;
          p_reason: string;
          p_source_bin_id?: string | null;
          p_dest_bin_id?: string | null;
          p_idempotency_key?: string | null;
        };
        Returns: {
          source_movement_id: string;
          dest_movement_id: string;
        }[];
      };
      rpc_record_payment_atomic: {
        Args: {
          p_invoice_id: string;
          p_amount: number;
          p_payment_mode: PaymentMode;
          p_payment_date?: string;
          p_reference_number?: string | null;
          p_notes?: string | null;
          p_idempotency_key?: string | null;
        };
        Returns: {
          payment_id: string;
          new_paid_amount: number;
          new_balance_amount: number;
          new_status: InvoiceStatus;
        }[];
      };
      rpc_issue_credit_note_atomic: {
        Args: {
          p_invoice_id: string;
          p_credit_note_number: string;
          p_reason: string;
          p_is_inter_state: boolean;
          p_items: Json;
          p_idempotency_key?: string | null;
        };
        Returns: {
          credit_note_id: string;
          credit_note_number: string;
          total_amount: number;
          new_invoice_balance: number;
          new_invoice_status: InvoiceStatus;
        }[];
      };
    };
    Enums: {
      user_role_type: UserRoleType;
      measurement_unit: MeasurementUnit;
      stock_movement_type: StockMovementType;
      customer_type: CustomerType;
      quotation_status: QuotationStatus;
      invoice_status: InvoiceStatus;
      payment_mode: PaymentMode;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}
