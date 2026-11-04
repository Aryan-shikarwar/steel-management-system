/**
 * Sri Jenukal Steel & Hardware — Supabase PostgreSQL Database Types
 * Generated & verified for enterprise ERP architecture.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRoleType = "owner" | "admin" | "sales_staff" | "inventory_staff";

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
