export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      admin_invites: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          id: string
          invited_by: string | null
          role: Database["public"]["Enums"]["app_role"]
          status: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          id?: string
          invited_by?: string | null
          role: Database["public"]["Enums"]["app_role"]
          status?: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          id?: string
          invited_by?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          status?: string
        }
        Relationships: []
      }
      announcements: {
        Row: {
          body: string | null
          created_at: string
          cta_label: string | null
          cta_link: string | null
          end_at: string | null
          frequency: string
          id: string
          image_url: string | null
          interval_hours: number | null
          priority: number
          start_at: string | null
          status: string
          title_bn: string
          title_en: string | null
          type: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          cta_label?: string | null
          cta_link?: string | null
          end_at?: string | null
          frequency?: string
          id?: string
          image_url?: string | null
          interval_hours?: number | null
          priority?: number
          start_at?: string | null
          status?: string
          title_bn: string
          title_en?: string | null
          type?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          body?: string | null
          created_at?: string
          cta_label?: string | null
          cta_link?: string | null
          end_at?: string | null
          frequency?: string
          id?: string
          image_url?: string | null
          interval_hours?: number | null
          priority?: number
          start_at?: string | null
          status?: string
          title_bn?: string
          title_en?: string | null
          type?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      answers: {
        Row: {
          author_id: string | null
          body: string
          created_at: string
          id: string
          is_published: boolean
          question_id: string
          representative_id: string | null
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          body: string
          created_at?: string
          id?: string
          is_published?: boolean
          question_id: string
          representative_id?: string | null
        }
        Update: {
          author_id?: string | null
          body?: string
          created_at?: string
          id?: string
          is_published?: boolean
          question_id?: string
          representative_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "answers_representative_id_fkey"
            columns: ["representative_id"]
            isOneToOne: false
            referencedRelation: "representatives"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: Json | null
          id: string
          record_id: string | null
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: Json | null
          id?: string
          record_id?: string | null
          table_name: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: Json | null
          id?: string
          record_id?: string | null
          table_name?: string
        }
        Relationships: []
      }
      citizen_submission_limits: {
        Row: {
          client_key: string
          form: string
          stamps: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_key: string
          form: string
          stamps?: string[]
          updated_at?: string
        }
        Update: {
          client_key?: string
          form?: string
          stamps?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      cms_migration_snapshots: {
        Row: {
          created_at: string
          id: string
          name: string
          snapshot: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          snapshot: NonNullable<Json>
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          snapshot?: NonNullable<Json>
        }
        Relationships: []
      }
      complaint_feedback: {
        Row: {
          communication_rating: number | null
          complaint_id: string
          created_at: string
          feedback: string | null
          id: string
          rating: number
          resolution_satisfied: boolean | null
        }
        ComputedFields: never
        Insert: {
          communication_rating?: number | null
          complaint_id: string
          created_at?: string
          feedback?: string | null
          id?: string
          rating: number
          resolution_satisfied?: boolean | null
        }
        Update: {
          communication_rating?: number | null
          complaint_id?: string
          created_at?: string
          feedback?: string | null
          id?: string
          rating?: number
          resolution_satisfied?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "complaint_feedback_complaint_id_fkey"
            columns: ["complaint_id"]
            isOneToOne: true
            referencedRelation: "complaints"
            referencedColumns: ["id"]
          },
        ]
      }
      complaint_messages: {
        Row: {
          body: string
          complaint_id: string
          created_at: string
          id: string
          sender_id: string | null
          sender_type: string
        }
        ComputedFields: never
        Insert: {
          body: string
          complaint_id: string
          created_at?: string
          id?: string
          sender_id?: string | null
          sender_type: string
        }
        Update: {
          body?: string
          complaint_id?: string
          created_at?: string
          id?: string
          sender_id?: string | null
          sender_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "complaint_messages_complaint_id_fkey"
            columns: ["complaint_id"]
            isOneToOne: false
            referencedRelation: "complaints"
            referencedColumns: ["id"]
          },
        ]
      }
      complaint_notes: {
        Row: {
          author_id: string | null
          body: string
          complaint_id: string
          created_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          body: string
          complaint_id: string
          created_at?: string
          id?: string
        }
        Update: {
          author_id?: string | null
          body?: string
          complaint_id?: string
          created_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "complaint_notes_complaint_id_fkey"
            columns: ["complaint_id"]
            isOneToOne: false
            referencedRelation: "complaints"
            referencedColumns: ["id"]
          },
        ]
      }
      complaint_private: {
        Row: {
          complaint_id: string
          created_at: string
          email: string | null
          failed_pin_attempts: number
          is_anonymous: boolean
          name: string | null
          phone: string | null
          pin_hash: string
          pin_locked_until: string | null
        }
        ComputedFields: never
        Insert: {
          complaint_id: string
          created_at?: string
          email?: string | null
          failed_pin_attempts?: number
          is_anonymous?: boolean
          name?: string | null
          phone?: string | null
          pin_hash: string
          pin_locked_until?: string | null
        }
        Update: {
          complaint_id?: string
          created_at?: string
          email?: string | null
          failed_pin_attempts?: number
          is_anonymous?: boolean
          name?: string | null
          phone?: string | null
          pin_hash?: string
          pin_locked_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "complaint_private_complaint_id_fkey"
            columns: ["complaint_id"]
            isOneToOne: true
            referencedRelation: "complaints"
            referencedColumns: ["id"]
          },
        ]
      }
      complaint_read_receipts: {
        Row: {
          complaint_id: string
          read_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          complaint_id: string
          read_at?: string
          user_id: string
        }
        Update: {
          complaint_id?: string
          read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "complaint_read_receipts_complaint_id_fkey"
            columns: ["complaint_id"]
            isOneToOne: false
            referencedRelation: "complaints"
            referencedColumns: ["id"]
          },
        ]
      }
      complaint_reviews: {
        Row: {
          complaint_id: string
          created_at: string
          id: string
          note: string | null
          recommendation: string
          reviewer_id: string
        }
        ComputedFields: never
        Insert: {
          complaint_id: string
          created_at?: string
          id?: string
          note?: string | null
          recommendation: string
          reviewer_id: string
        }
        Update: {
          complaint_id?: string
          created_at?: string
          id?: string
          note?: string | null
          recommendation?: string
          reviewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "complaint_reviews_complaint_id_fkey"
            columns: ["complaint_id"]
            isOneToOne: false
            referencedRelation: "complaints"
            referencedColumns: ["id"]
          },
        ]
      }
      complaint_updates: {
        Row: {
          actor_id: string | null
          complaint_id: string
          created_at: string
          id: string
          note: string | null
          status: Database["public"]["Enums"]["complaint_status"]
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          complaint_id: string
          created_at?: string
          id?: string
          note?: string | null
          status: Database["public"]["Enums"]["complaint_status"]
        }
        Update: {
          actor_id?: string | null
          complaint_id?: string
          created_at?: string
          id?: string
          note?: string | null
          status?: Database["public"]["Enums"]["complaint_status"]
        }
        Relationships: [
          {
            foreignKeyName: "complaint_updates_complaint_id_fkey"
            columns: ["complaint_id"]
            isOneToOne: false
            referencedRelation: "complaints"
            referencedColumns: ["id"]
          },
        ]
      }
      complaints: {
        Row: {
          archived_at: string | null
          assigned_to: string | null
          category: string
          citizen_id: string | null
          created_at: string
          delete_reason: string | null
          deleted_at: string | null
          description: string
          id: string
          is_published: boolean
          location: string | null
          priority: string
          status: Database["public"]["Enums"]["complaint_status"]
          status_note: string | null
          title: string
          tracking_no: string
          updated_at: string
          village_id: string | null
          wants_public: boolean
          ward_id: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          assigned_to?: string | null
          category: string
          citizen_id?: string | null
          created_at?: string
          delete_reason?: string | null
          deleted_at?: string | null
          description: string
          id?: string
          is_published?: boolean
          location?: string | null
          priority?: string
          status?: Database["public"]["Enums"]["complaint_status"]
          status_note?: string | null
          title: string
          tracking_no: string
          updated_at?: string
          village_id?: string | null
          wants_public?: boolean
          ward_id?: string | null
        }
        Update: {
          archived_at?: string | null
          assigned_to?: string | null
          category?: string
          citizen_id?: string | null
          created_at?: string
          delete_reason?: string | null
          deleted_at?: string | null
          description?: string
          id?: string
          is_published?: boolean
          location?: string | null
          priority?: string
          status?: Database["public"]["Enums"]["complaint_status"]
          status_note?: string | null
          title?: string
          tracking_no?: string
          updated_at?: string
          village_id?: string | null
          wants_public?: boolean
          ward_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "complaints_village_id_fkey"
            columns: ["village_id"]
            isOneToOne: false
            referencedRelation: "villages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "complaints_ward_id_fkey"
            columns: ["ward_id"]
            isOneToOne: false
            referencedRelation: "wards"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_messages: {
        Row: {
          assigned_to: string | null
          body: string
          client_hash: string
          created_at: string
          email: string
          id: string
          name: string
          phone: string | null
          reply: string | null
          status: string
          subject: string
          submission_key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          body: string
          client_hash: string
          created_at?: string
          email: string
          id?: string
          name: string
          phone?: string | null
          reply?: string | null
          status?: string
          subject: string
          submission_key: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          body?: string
          client_hash?: string
          created_at?: string
          email?: string
          id?: string
          name?: string
          phone?: string | null
          reply?: string | null
          status?: string
          subject?: string
          submission_key?: string
          updated_at?: string
        }
        Relationships: []
      }
      content_versions: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: string
          record_id: string
          snapshot: NonNullable<Json>
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: string
          record_id: string
          snapshot: NonNullable<Json>
          table_name: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: string
          record_id?: string
          snapshot?: NonNullable<Json>
          table_name?: string
        }
        Relationships: []
      }
      documents: {
        Row: {
          category: string | null
          created_at: string
          file_url: string
          fiscal_year: string | null
          id: string
          is_published: boolean
          title: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          file_url: string
          fiscal_year?: string | null
          id?: string
          is_published?: boolean
          title: string
        }
        Update: {
          category?: string | null
          created_at?: string
          file_url?: string
          fiscal_year?: string | null
          id?: string
          is_published?: boolean
          title?: string
        }
        Relationships: []
      }
      evidence_reviews: {
        Row: {
          complaint_id: string
          created_at: string
          decision: string
          file_name: string
          id: string
          note: string | null
          reviewer_id: string
        }
        ComputedFields: never
        Insert: {
          complaint_id: string
          created_at?: string
          decision: string
          file_name: string
          id?: string
          note?: string | null
          reviewer_id: string
        }
        Update: {
          complaint_id?: string
          created_at?: string
          decision?: string
          file_name?: string
          id?: string
          note?: string | null
          reviewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "evidence_reviews_complaint_id_fkey"
            columns: ["complaint_id"]
            isOneToOne: false
            referencedRelation: "complaints"
            referencedColumns: ["id"]
          },
        ]
      }
      feature_flags: {
        Row: {
          description: string | null
          key: string
          label_bn: string
          maintenance_message: string | null
          state: string
          unavailable_message: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          key: string
          label_bn: string
          maintenance_message?: string | null
          state?: string
          unavailable_message?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          description?: string | null
          key?: string
          label_bn?: string
          maintenance_message?: string | null
          state?: string
          unavailable_message?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      financial_records: {
        Row: {
          amount: number
          category: string | null
          created_at: string
          document_reference: string | null
          fiscal_year: string
          funding_authority: string | null
          id: string
          is_published: boolean
          kind: string
          project_id: string | null
          scope_key: string | null
          source_url: string | null
          title: string
          transaction_date: string | null
          updated_at: string
          verification_status: Database["public"]["Enums"]["verification_status"]
          village_id: string | null
          ward_id: string | null
          workflow_state: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category?: string | null
          created_at?: string
          document_reference?: string | null
          fiscal_year: string
          funding_authority?: string | null
          id?: string
          is_published?: boolean
          kind: string
          project_id?: string | null
          scope_key?: string | null
          source_url?: string | null
          title: string
          transaction_date?: string | null
          updated_at?: string
          verification_status?: Database["public"]["Enums"]["verification_status"]
          village_id?: string | null
          ward_id?: string | null
          workflow_state?: string
        }
        Update: {
          amount?: number
          category?: string | null
          created_at?: string
          document_reference?: string | null
          fiscal_year?: string
          funding_authority?: string | null
          id?: string
          is_published?: boolean
          kind?: string
          project_id?: string | null
          scope_key?: string | null
          source_url?: string | null
          title?: string
          transaction_date?: string | null
          updated_at?: string
          verification_status?: Database["public"]["Enums"]["verification_status"]
          village_id?: string | null
          ward_id?: string | null
          workflow_state?: string
        }
        Relationships: [
          {
            foreignKeyName: "financial_records_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_records_village_id_fkey"
            columns: ["village_id"]
            isOneToOne: false
            referencedRelation: "villages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_records_ward_id_fkey"
            columns: ["ward_id"]
            isOneToOne: false
            referencedRelation: "wards"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_years: {
        Row: {
          created_at: string
          end_date: string | null
          id: string
          label: string
          start_date: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          end_date?: string | null
          id?: string
          label: string
          start_date?: string | null
        }
        Update: {
          created_at?: string
          end_date?: string | null
          id?: string
          label?: string
          start_date?: string | null
        }
        Relationships: []
      }
      homepage_sections: {
        Row: {
          body: string | null
          created_at: string
          cta_label: string | null
          cta_link: string | null
          enabled: boolean
          heading: string | null
          id: string
          image_url: string | null
          key: string
          sort_order: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          cta_label?: string | null
          cta_link?: string | null
          enabled?: boolean
          heading?: string | null
          id?: string
          image_url?: string | null
          key: string
          sort_order?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          body?: string | null
          created_at?: string
          cta_label?: string | null
          cta_link?: string | null
          enabled?: boolean
          heading?: string | null
          id?: string
          image_url?: string | null
          key?: string
          sort_order?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      media: {
        Row: {
          alt_text: string | null
          bucket: string
          category: string | null
          created_at: string
          file_size: number | null
          id: string
          mime_type: string | null
          path: string
          title: string | null
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          alt_text?: string | null
          bucket?: string
          category?: string | null
          created_at?: string
          file_size?: number | null
          id?: string
          mime_type?: string | null
          path: string
          title?: string | null
          uploaded_by?: string | null
        }
        Update: {
          alt_text?: string | null
          bucket?: string
          category?: string | null
          created_at?: string
          file_size?: number | null
          id?: string
          mime_type?: string | null
          path?: string
          title?: string | null
          uploaded_by?: string | null
        }
        Relationships: []
      }
      menu_items: {
        Row: {
          created_at: string
          enabled: boolean
          id: string
          label: string
          location: string
          parent_id: string | null
          sort_order: number
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          id?: string
          label: string
          location?: string
          parent_id?: string | null
          sort_order?: number
          updated_at?: string
          url: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          id?: string
          label?: string
          location?: string
          parent_id?: string | null
          sort_order?: number
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "menu_items_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
        ]
      }
      news: {
        Row: {
          ai_assisted: boolean
          archived_at: string | null
          body: string | null
          category: string | null
          collected: boolean
          created_at: string
          featured_image: string | null
          id: string
          image_alt: string | null
          image_caption: string | null
          is_demo: boolean
          is_featured: boolean
          is_published: boolean
          keywords: string[]
          location_tags: string[]
          published_at: string
          seo_description: string | null
          seo_title: string | null
          slug: string | null
          source_name: string | null
          source_published_at: string | null
          source_url: string | null
          subcategory: string | null
          summary: string | null
          title: string
          updated_at: string
          updated_by: string | null
          village_id: string | null
          ward_id: string | null
          workflow_state: string
        }
        ComputedFields: never
        Insert: {
          ai_assisted?: boolean
          archived_at?: string | null
          body?: string | null
          category?: string | null
          collected?: boolean
          created_at?: string
          featured_image?: string | null
          id?: string
          image_alt?: string | null
          image_caption?: string | null
          is_demo?: boolean
          is_featured?: boolean
          is_published?: boolean
          keywords?: string[]
          location_tags?: string[]
          published_at?: string
          seo_description?: string | null
          seo_title?: string | null
          slug?: string | null
          source_name?: string | null
          source_published_at?: string | null
          source_url?: string | null
          subcategory?: string | null
          summary?: string | null
          title: string
          updated_at?: string
          updated_by?: string | null
          village_id?: string | null
          ward_id?: string | null
          workflow_state?: string
        }
        Update: {
          ai_assisted?: boolean
          archived_at?: string | null
          body?: string | null
          category?: string | null
          collected?: boolean
          created_at?: string
          featured_image?: string | null
          id?: string
          image_alt?: string | null
          image_caption?: string | null
          is_demo?: boolean
          is_featured?: boolean
          is_published?: boolean
          keywords?: string[]
          location_tags?: string[]
          published_at?: string
          seo_description?: string | null
          seo_title?: string | null
          slug?: string | null
          source_name?: string | null
          source_published_at?: string | null
          source_url?: string | null
          subcategory?: string | null
          summary?: string | null
          title?: string
          updated_at?: string
          updated_by?: string | null
          village_id?: string | null
          ward_id?: string | null
          workflow_state?: string
        }
        Relationships: [
          {
            foreignKeyName: "news_village_id_fkey"
            columns: ["village_id"]
            isOneToOne: false
            referencedRelation: "villages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "news_ward_id_fkey"
            columns: ["ward_id"]
            isOneToOne: false
            referencedRelation: "wards"
            referencedColumns: ["id"]
          },
        ]
      }
      news_automation: {
        Row: {
          ai_requests_today: number
          area_keywords: string[]
          budget_day: string | null
          candidates_today: number
          daily_limit: number
          free_tier_confirmed: boolean
          id: boolean
          last_result: Json | null
          last_run_at: string | null
          lease_token: string | null
          lease_until: string | null
          model: string
          paused_reason: string | null
          provider: string
          relevance_threshold: number
          terms_confirmed: boolean
        }
        ComputedFields: never
        Insert: {
          ai_requests_today?: number
          area_keywords?: string[]
          budget_day?: string | null
          candidates_today?: number
          daily_limit?: number
          free_tier_confirmed?: boolean
          id?: boolean
          last_result?: Json | null
          last_run_at?: string | null
          lease_token?: string | null
          lease_until?: string | null
          model?: string
          paused_reason?: string | null
          provider?: string
          relevance_threshold?: number
          terms_confirmed?: boolean
        }
        Update: {
          ai_requests_today?: number
          area_keywords?: string[]
          budget_day?: string | null
          candidates_today?: number
          daily_limit?: number
          free_tier_confirmed?: boolean
          id?: boolean
          last_result?: Json | null
          last_run_at?: string | null
          lease_token?: string | null
          lease_until?: string | null
          model?: string
          paused_reason?: string | null
          provider?: string
          relevance_threshold?: number
          terms_confirmed?: boolean
        }
        Relationships: []
      }
      news_editorial: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          duplicate_of: string | null
          editorial_notes: string | null
          human_edited: boolean
          news_id: string
          original_description: string | null
          original_title: string | null
          original_url: string | null
          processing_attempts: number
          processing_error: string | null
          processing_started_at: string | null
          processing_state: string
          processing_token: string | null
          relevance_score: number
          sensitive: boolean
          source_id: string | null
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          duplicate_of?: string | null
          editorial_notes?: string | null
          human_edited?: boolean
          news_id: string
          original_description?: string | null
          original_title?: string | null
          original_url?: string | null
          processing_attempts?: number
          processing_error?: string | null
          processing_started_at?: string | null
          processing_state?: string
          processing_token?: string | null
          relevance_score?: number
          sensitive?: boolean
          source_id?: string | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          duplicate_of?: string | null
          editorial_notes?: string | null
          human_edited?: boolean
          news_id?: string
          original_description?: string | null
          original_title?: string | null
          original_url?: string | null
          processing_attempts?: number
          processing_error?: string | null
          processing_started_at?: string | null
          processing_state?: string
          processing_token?: string | null
          relevance_score?: number
          sensitive?: boolean
          source_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "news_editorial_duplicate_of_fkey"
            columns: ["duplicate_of"]
            isOneToOne: false
            referencedRelation: "news"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "news_editorial_news_id_fkey"
            columns: ["news_id"]
            isOneToOne: true
            referencedRelation: "news"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "news_editorial_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "news_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      news_redirects: {
        Row: {
          news_id: string
          old_slug: string
        }
        ComputedFields: never
        Insert: {
          news_id: string
          old_slug: string
        }
        Update: {
          news_id?: string
          old_slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "news_redirects_news_id_fkey"
            columns: ["news_id"]
            isOneToOne: false
            referencedRelation: "news"
            referencedColumns: ["id"]
          },
        ]
      }
      news_sources: {
        Row: {
          api_url: string | null
          categories: string[]
          created_at: string
          enabled: boolean
          feed_url: string | null
          geography: string[]
          id: string
          last_error: string | null
          last_success_at: string | null
          last_test_at: string | null
          name: string
          permission_confirmed: boolean
          permission_notes: string | null
          priority: number
          source_type: string
          status: string
          website_url: string
        }
        ComputedFields: never
        Insert: {
          api_url?: string | null
          categories?: string[]
          created_at?: string
          enabled?: boolean
          feed_url?: string | null
          geography?: string[]
          id?: string
          last_error?: string | null
          last_success_at?: string | null
          last_test_at?: string | null
          name: string
          permission_confirmed?: boolean
          permission_notes?: string | null
          priority?: number
          source_type?: string
          status?: string
          website_url: string
        }
        Update: {
          api_url?: string | null
          categories?: string[]
          created_at?: string
          enabled?: boolean
          feed_url?: string | null
          geography?: string[]
          id?: string
          last_error?: string | null
          last_success_at?: string | null
          last_test_at?: string | null
          name?: string
          permission_confirmed?: boolean
          permission_notes?: string | null
          priority?: number
          source_type?: string
          status?: string
          website_url?: string
        }
        Relationships: []
      }
      notices: {
        Row: {
          archived_at: string | null
          body: string | null
          created_at: string
          featured_image: string | null
          id: string
          is_demo: boolean
          is_featured: boolean
          is_published: boolean
          published_at: string
          source_url: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          body?: string | null
          created_at?: string
          featured_image?: string | null
          id?: string
          is_demo?: boolean
          is_featured?: boolean
          is_published?: boolean
          published_at?: string
          source_url?: string | null
          title: string
        }
        Update: {
          archived_at?: string | null
          body?: string | null
          created_at?: string
          featured_image?: string | null
          id?: string
          is_demo?: boolean
          is_featured?: boolean
          is_published?: boolean
          published_at?: string
          source_url?: string | null
          title?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          link: string | null
          read_at: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read_at?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read_at?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      page_redirects: {
        Row: {
          created_at: string
          id: string
          old_slug: string
          page_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          old_slug: string
          page_id: string
        }
        Update: {
          created_at?: string
          id?: string
          old_slug?: string
          page_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "page_redirects_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["id"]
          },
        ]
      }
      page_visibility: {
        Row: {
          hide_at: string | null
          nav_visible: boolean
          noindex: boolean
          publish_at: string | null
          route_key: string
          title_bn: string
          unavailable_message: string | null
          updated_at: string
          updated_by: string | null
          visible: boolean
        }
        ComputedFields: never
        Insert: {
          hide_at?: string | null
          nav_visible?: boolean
          noindex?: boolean
          publish_at?: string | null
          route_key: string
          title_bn: string
          unavailable_message?: string | null
          updated_at?: string
          updated_by?: string | null
          visible?: boolean
        }
        Update: {
          hide_at?: string | null
          nav_visible?: boolean
          noindex?: boolean
          publish_at?: string | null
          route_key?: string
          title_bn?: string
          unavailable_message?: string | null
          updated_at?: string
          updated_by?: string | null
          visible?: boolean
        }
        Relationships: []
      }
      pages: {
        Row: {
          blocks: NonNullable<Json>
          created_at: string
          created_by: string | null
          draft_content: Json | null
          id: string
          og_image: string | null
          published_at: string | null
          route_path: string | null
          seo_description: string | null
          seo_title: string | null
          slug: string
          status: string
          title_bn: string
          title_en: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          blocks?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          draft_content?: Json | null
          id?: string
          og_image?: string | null
          published_at?: string | null
          route_path?: string | null
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          status?: string
          title_bn: string
          title_en?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          blocks?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          draft_content?: Json | null
          id?: string
          og_image?: string | null
          published_at?: string | null
          route_path?: string | null
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          status?: string
          title_bn?: string
          title_en?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      project_categories: {
        Row: {
          enabled: boolean
          id: string
          label: string
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          id?: string
          label: string
        }
        Update: {
          enabled?: boolean
          id?: string
          label?: string
        }
        Relationships: []
      }
      project_progress_updates: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          image_url: string | null
          is_published: boolean
          progress_percent: number | null
          project_id: string
          source_url: string | null
          stage: string | null
          title: string
          update_date: string
          verification_status: Database["public"]["Enums"]["verification_status"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_published?: boolean
          progress_percent?: number | null
          project_id: string
          source_url?: string | null
          stage?: string | null
          title: string
          update_date?: string
          verification_status?: Database["public"]["Enums"]["verification_status"]
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_published?: boolean
          progress_percent?: number | null
          project_id?: string
          source_url?: string | null
          stage?: string | null
          title?: string
          update_date?: string
          verification_status?: Database["public"]["Enums"]["verification_status"]
        }
        Relationships: [
          {
            foreignKeyName: "project_progress_updates_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          actual_end: string | null
          allocation: number | null
          category: string | null
          contractor: string | null
          created_at: string
          description: string | null
          expected_end: string | null
          expenditure: number | null
          fiscal_year: string | null
          funding_source: string | null
          id: string
          image_url: string | null
          implementing_authority: string | null
          is_demo: boolean
          is_published: boolean
          latitude: number | null
          longitude: number | null
          progress_percent: number
          reference_no: string | null
          released_amount: number | null
          source_url: string | null
          start_date: string | null
          status: string
          title: string
          updated_at: string
          verification_status: Database["public"]["Enums"]["verification_status"]
          village_id: string | null
          ward_id: string | null
          workflow_state: string
        }
        ComputedFields: never
        Insert: {
          actual_end?: string | null
          allocation?: number | null
          category?: string | null
          contractor?: string | null
          created_at?: string
          description?: string | null
          expected_end?: string | null
          expenditure?: number | null
          fiscal_year?: string | null
          funding_source?: string | null
          id?: string
          image_url?: string | null
          implementing_authority?: string | null
          is_demo?: boolean
          is_published?: boolean
          latitude?: number | null
          longitude?: number | null
          progress_percent?: number
          reference_no?: string | null
          released_amount?: number | null
          source_url?: string | null
          start_date?: string | null
          status?: string
          title: string
          updated_at?: string
          verification_status?: Database["public"]["Enums"]["verification_status"]
          village_id?: string | null
          ward_id?: string | null
          workflow_state?: string
        }
        Update: {
          actual_end?: string | null
          allocation?: number | null
          category?: string | null
          contractor?: string | null
          created_at?: string
          description?: string | null
          expected_end?: string | null
          expenditure?: number | null
          fiscal_year?: string | null
          funding_source?: string | null
          id?: string
          image_url?: string | null
          implementing_authority?: string | null
          is_demo?: boolean
          is_published?: boolean
          latitude?: number | null
          longitude?: number | null
          progress_percent?: number
          reference_no?: string | null
          released_amount?: number | null
          source_url?: string | null
          start_date?: string | null
          status?: string
          title?: string
          updated_at?: string
          verification_status?: Database["public"]["Enums"]["verification_status"]
          village_id?: string | null
          ward_id?: string | null
          workflow_state?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_village_id_fkey"
            columns: ["village_id"]
            isOneToOne: false
            referencedRelation: "villages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_ward_id_fkey"
            columns: ["ward_id"]
            isOneToOne: false
            referencedRelation: "wards"
            referencedColumns: ["id"]
          },
        ]
      }
      questions: {
        Row: {
          asker_name: string | null
          created_at: string
          id: string
          is_published: boolean
          question: string
          representative_id: string | null
          reviewed_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          asker_name?: string | null
          created_at?: string
          id?: string
          is_published?: boolean
          question: string
          representative_id?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Update: {
          asker_name?: string | null
          created_at?: string
          id?: string
          is_published?: boolean
          question?: string
          representative_id?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "questions_representative_id_fkey"
            columns: ["representative_id"]
            isOneToOne: false
            referencedRelation: "representatives"
            referencedColumns: ["id"]
          },
        ]
      }
      representative_terms: {
        Row: {
          created_at: string
          id: string
          is_published: boolean
          position: string
          representative_id: string
          source_url: string | null
          term_end: string | null
          term_start: string | null
          verification_status: Database["public"]["Enums"]["verification_status"]
          ward_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_published?: boolean
          position: string
          representative_id: string
          source_url?: string | null
          term_end?: string | null
          term_start?: string | null
          verification_status?: Database["public"]["Enums"]["verification_status"]
          ward_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          is_published?: boolean
          position?: string
          representative_id?: string
          source_url?: string | null
          term_end?: string | null
          term_start?: string | null
          verification_status?: Database["public"]["Enums"]["verification_status"]
          ward_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "representative_terms_representative_id_fkey"
            columns: ["representative_id"]
            isOneToOne: false
            referencedRelation: "representatives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "representative_terms_ward_id_fkey"
            columns: ["ward_id"]
            isOneToOne: false
            referencedRelation: "wards"
            referencedColumns: ["id"]
          },
        ]
      }
      representatives: {
        Row: {
          account_enabled: boolean
          biography: string | null
          created_at: string
          id: string
          is_published: boolean
          name_bn: string | null
          name_en: string | null
          photo_url: string | null
          position: string
          public_email: string | null
          public_phone: string | null
          responsibilities: string | null
          source_url: string | null
          status: string
          term: string | null
          term_end: string | null
          term_start: string | null
          updated_at: string
          user_id: string | null
          verification_status: Database["public"]["Enums"]["verification_status"]
          ward_id: string | null
          workflow_state: string
        }
        ComputedFields: never
        Insert: {
          account_enabled?: boolean
          biography?: string | null
          created_at?: string
          id?: string
          is_published?: boolean
          name_bn?: string | null
          name_en?: string | null
          photo_url?: string | null
          position: string
          public_email?: string | null
          public_phone?: string | null
          responsibilities?: string | null
          source_url?: string | null
          status?: string
          term?: string | null
          term_end?: string | null
          term_start?: string | null
          updated_at?: string
          user_id?: string | null
          verification_status?: Database["public"]["Enums"]["verification_status"]
          ward_id?: string | null
          workflow_state?: string
        }
        Update: {
          account_enabled?: boolean
          biography?: string | null
          created_at?: string
          id?: string
          is_published?: boolean
          name_bn?: string | null
          name_en?: string | null
          photo_url?: string | null
          position?: string
          public_email?: string | null
          public_phone?: string | null
          responsibilities?: string | null
          source_url?: string | null
          status?: string
          term?: string | null
          term_end?: string | null
          term_start?: string | null
          updated_at?: string
          user_id?: string | null
          verification_status?: Database["public"]["Enums"]["verification_status"]
          ward_id?: string | null
          workflow_state?: string
        }
        Relationships: [
          {
            foreignKeyName: "representatives_ward_id_fkey"
            columns: ["ward_id"]
            isOneToOne: false
            referencedRelation: "wards"
            referencedColumns: ["id"]
          },
        ]
      }
      role_permissions: {
        Row: {
          id: string
          permission: string
          role: Database["public"]["Enums"]["app_role"]
        }
        ComputedFields: never
        Insert: {
          id?: string
          permission: string
          role: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          id?: string
          permission?: string
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          id: string
          key: string
          updated_at: string
          value: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          key: string
          updated_at?: string
          value?: string | null
        }
        Update: {
          id?: string
          key?: string
          updated_at?: string
          value?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      verification_reviews: {
        Row: {
          created_at: string
          decision: string
          entity_type: string
          id: string
          note: string | null
          record_id: string
          reviewer_id: string
          source_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decision: string
          entity_type: string
          id?: string
          note?: string | null
          record_id: string
          reviewer_id: string
          source_url?: string | null
        }
        Update: {
          created_at?: string
          decision?: string
          entity_type?: string
          id?: string
          note?: string | null
          record_id?: string
          reviewer_id?: string
          source_url?: string | null
        }
        Relationships: []
      }
      villages: {
        Row: {
          created_at: string
          description: string | null
          education: string | null
          health: string | null
          id: string
          infrastructure: string | null
          name_bn: string
          name_en: string | null
          public_facilities: string | null
          slug: string
          source_updated_at: string | null
          source_url: string | null
          updated_at: string
          verification_status: Database["public"]["Enums"]["verification_status"]
          ward_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          education?: string | null
          health?: string | null
          id?: string
          infrastructure?: string | null
          name_bn: string
          name_en?: string | null
          public_facilities?: string | null
          slug: string
          source_updated_at?: string | null
          source_url?: string | null
          updated_at?: string
          verification_status?: Database["public"]["Enums"]["verification_status"]
          ward_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          education?: string | null
          health?: string | null
          id?: string
          infrastructure?: string | null
          name_bn?: string
          name_en?: string | null
          public_facilities?: string | null
          slug?: string
          source_updated_at?: string | null
          source_url?: string | null
          updated_at?: string
          verification_status?: Database["public"]["Enums"]["verification_status"]
          ward_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "villages_ward_id_fkey"
            columns: ["ward_id"]
            isOneToOne: false
            referencedRelation: "wards"
            referencedColumns: ["id"]
          },
        ]
      }
      wards: {
        Row: {
          created_at: string
          id: string
          name_bn: string
          number: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name_bn: string
          number: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name_bn?: string
          number?: number
          updated_at?: string
        }
        Relationships: []
      }
      website_content: {
        Row: {
          content_type: string
          id: string
          key: string
          label: string
          original_value: string
          page: string
          published_value: string
          section: string
          source_file: string
          source_key: string | null
          source_kind: string
          source_line: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          content_type?: string
          id?: string
          key: string
          label: string
          original_value: string
          page: string
          published_value: string
          section: string
          source_file: string
          source_key?: string | null
          source_kind?: string
          source_line: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          content_type?: string
          id?: string
          key?: string
          label?: string
          original_value?: string
          page?: string
          published_value?: string
          section?: string
          source_file?: string
          source_key?: string | null
          source_kind?: string
          source_line?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      website_content_drafts: {
        Row: {
          content_id: string
          updated_at: string
          updated_by: string | null
          value: string
        }
        ComputedFields: never
        Insert: {
          content_id: string
          updated_at?: string
          updated_by?: string | null
          value: string
        }
        Update: {
          content_id?: string
          updated_at?: string
          updated_by?: string | null
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "website_content_drafts_content_id_fkey"
            columns: ["content_id"]
            isOneToOne: true
            referencedRelation: "website_content"
            referencedColumns: ["id"]
          },
        ]
      }
      website_content_revisions: {
        Row: {
          action: string
          actor_id: string | null
          content_id: string
          created_at: string
          id: string
          value: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          content_id: string
          created_at?: string
          id?: string
          value: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          content_id?: string
          created_at?: string
          id?: string
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "website_content_revisions_content_id_fkey"
            columns: ["content_id"]
            isOneToOne: false
            referencedRelation: "website_content"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      acquire_news_run: { Args: { _token: string }; Returns: Json }
      claim_news_ai: {
        Args: { _news_id: string; _token: string }
        Returns: boolean
      }
      claim_super_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      complete_news_ai: {
        Args: {
          _error: string
          _news_id: string
          _pause: string
          _payload: Json
          _token: string
        }
        Returns: boolean
      }
      delete_question_permanent: {
        Args: { _confirm_text: string; _question_id: string; _reason: string }
        Returns: undefined
      }
      feature_available: { Args: { _key: string }; Returns: boolean }
      finish_news_run: {
        Args: { _count: number; _result: Json; _token: string }
        Returns: undefined
      }
      has_civic_access: { Args: { _domain: string }; Returns: boolean }
      has_permission: {
        Args: { _permission: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      insert_collected_news: {
        Args: {
          _date: string
          _description: string
          _duplicate: string
          _score: number
          _sensitive: boolean
          _source: string
          _title: string
          _url: string
        }
        Returns: string
      }
      insert_news_candidate: {
        Args: { _item: Json; _token: string }
        Returns: string
      }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      link_complaint: {
        Args: { _pin: string; _tracking_no: string }
        Returns: boolean
      }
      media_bucket_is_public: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      notification_snapshot: { Args: Record<PropertyKey, never>; Returns: Json }
      notify_role: {
        Args: {
          _body: string
          _link: string
          _role: Database["public"]["Enums"]["app_role"]
          _title: string
          _type: string
        }
        Returns: undefined
      }
      notify_user: {
        Args: {
          _body: string
          _link: string
          _title: string
          _type: string
          _user_id: string
        }
        Returns: undefined
      }
      own_complaint_messages: { Args: { _complaint_id: string }; Returns: Json }
      post_complaint_message: {
        Args: { _body: string; _pin: string; _tracking_no: string }
        Returns: boolean
      }
      post_own_complaint_message: {
        Args: { _body: string; _complaint_id: string }
        Returns: boolean
      }
      post_staff_message: {
        Args: { _body: string; _complaint_id: string }
        Returns: boolean
      }
      public_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      restore_website_content: {
        Args: { _revision_id: string }
        Returns: undefined
      }
      retry_news_ai: { Args: { _news_id: string }; Returns: boolean }
      save_announcement: {
        Args: {
          _body?: string
          _cta_label?: string
          _cta_link?: string
          _end_at?: string
          _frequency?: string
          _id?: string
          _image_url?: string
          _interval_hours?: number
          _priority?: number
          _start_at?: string
          _status?: string
          _title_bn?: string
          _title_en?: string
          _type?: string
        }
        Returns: string
      }
      save_website_content: {
        Args: { _key: string; _publish?: boolean; _value: string }
        Returns: undefined
      }
      search_published_content: {
        Args: { _page?: number; _query: string }
        Returns: Json
      }
      set_feature_flag: {
        Args: {
          _key: string
          _maintenance_message?: string
          _state: string
          _unavailable_message?: string
        }
        Returns: undefined
      }
      set_page_visibility: {
        Args: {
          _hide_at?: string
          _nav_visible: boolean
          _noindex: boolean
          _publish_at?: string
          _route_key: string
          _unavailable_message?: string
          _visible: boolean
        }
        Returns: undefined
      }
      set_user_role: {
        Args: {
          _grant: boolean
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: undefined
      }
      submit_complaint: {
        Args: {
          _category: string
          _description: string
          _email?: string
          _is_anonymous: boolean
          _location: string
          _name: string
          _phone: string
          _pin: string
          _title: string
          _village_id: string
          _wants_public: boolean
        }
        Returns: string
      }
      submit_contact: {
        Args: {
          _body: string
          _client_hash: string
          _email: string
          _key: string
          _name: string
          _phone: string
          _subject: string
        }
        Returns: string
      }
      submit_feedback: {
        Args: {
          _communication_rating: number
          _feedback: string
          _pin: string
          _rating: number
          _resolution_satisfied: boolean
          _tracking_no: string
        }
        Returns: boolean
      }
      submit_guarded_citizen_form: {
        Args: {
          _client_key: string
          _elapsed_ms?: number
          _form: string
          _honeypot?: string
          _payload: Json
          _user_id?: string
        }
        Returns: string
      }
      submit_question: {
        Args: { _name: string; _question: string }
        Returns: undefined
      }
      super_admin_exists: { Args: Record<PropertyKey, never>; Returns: boolean }
      track_complaint: {
        Args: { _pin: string; _tracking_no: string }
        Returns: Json
      }
      verify_complaint_pin: {
        Args: { _complaint_id: string; _pin: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role:
        | "super_admin"
        | "editor"
        | "moderator"
        | "representative"
        | "resident"
        | "content_editor"
        | "complaint_reviewer"
      complaint_status:
        | "submitted"
        | "under_review"
        | "forwarded"
        | "in_progress"
        | "resolved"
        | "rejected"
        | "received"
        | "info_requested"
        | "archived"
      verification_status: "unverified" | "preliminary" | "verified"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: [
        "super_admin",
        "editor",
        "moderator",
        "representative",
        "resident",
        "content_editor",
        "complaint_reviewer",
      ],
      complaint_status: [
        "submitted",
        "under_review",
        "forwarded",
        "in_progress",
        "resolved",
        "rejected",
        "received",
        "info_requested",
        "archived",
      ],
      verification_status: ["unverified", "preliminary", "verified"],
    },
  },
} as const
