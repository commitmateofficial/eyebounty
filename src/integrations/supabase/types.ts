export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instanciate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "12.2.12 (cd3cf9e)"
  }
  public: {
    Tables: {
      applications: {
        Row: {
          applied_at: string
          content_url: string
          creator_id: string
          creator_name: string
          earned_amount: number
          id: string
          notes: string | null
          opportunity_id: string
          platform: string
          reviewed_at: string | null
          social_media_link: string | null
          status: string
          updated_at: string
          view_count: number
        }
        Insert: {
          applied_at?: string
          content_url: string
          creator_id: string
          creator_name: string
          earned_amount?: number
          id?: string
          notes?: string | null
          opportunity_id: string
          platform: string
          reviewed_at?: string | null
          social_media_link?: string | null
          status: string
          updated_at?: string
          view_count?: number
        }
        Update: {
          applied_at?: string
          content_url?: string
          creator_id?: string
          creator_name?: string
          earned_amount?: number
          id?: string
          notes?: string | null
          opportunity_id?: string
          platform?: string
          reviewed_at?: string | null
          social_media_link?: string | null
          status?: string
          updated_at?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "applications_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_fundings: {
        Row: {
          amount: number
          brand_id: string
          created_at: string
          funded_at: string | null
          id: string
          opportunity_id: string
          paystack_reference: string
          paystack_transaction_id: string | null
          status: string
          updated_at: string
        }
        Insert: {
          amount: number
          brand_id: string
          created_at?: string
          funded_at?: string | null
          id?: string
          opportunity_id: string
          paystack_reference: string
          paystack_transaction_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          brand_id?: string
          created_at?: string
          funded_at?: string | null
          id?: string
          opportunity_id?: string
          paystack_reference?: string
          paystack_transaction_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_fundings_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_payouts: {
        Row: {
          amount: number
          application_id: string
          created_at: string
          creator_id: string
          id: string
          opportunity_id: string
          paid_at: string | null
          paystack_recipient_code: string | null
          paystack_reference: string | null
          status: string
          updated_at: string
          view_count: number
        }
        Insert: {
          amount: number
          application_id: string
          created_at?: string
          creator_id: string
          id?: string
          opportunity_id: string
          paid_at?: string | null
          paystack_recipient_code?: string | null
          paystack_reference?: string | null
          status?: string
          updated_at?: string
          view_count?: number
        }
        Update: {
          amount?: number
          application_id?: string
          created_at?: string
          creator_id?: string
          id?: string
          opportunity_id?: string
          paid_at?: string | null
          paystack_recipient_code?: string | null
          paystack_reference?: string | null
          status?: string
          updated_at?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "creator_payouts_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "creator_payouts_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunities: {
        Row: {
          brand: string
          brand_id: string
          cap_per_creator: number
          created_at: string
          creators_worked_with: number | null
          current_budget: number | null
          description: string
          id: string
          payment_rate: number
          product_images: string[] | null
          requirements: string
          sample_video_url: string | null
          status: string
          tags: string[]
          title: string
          total_budget: number
          total_funded: number | null
          total_paid_out: number | null
          total_views_generated: number | null
          updated_at: string
        }
        Insert: {
          brand: string
          brand_id: string
          cap_per_creator: number
          created_at?: string
          creators_worked_with?: number | null
          current_budget?: number | null
          description: string
          id?: string
          payment_rate: number
          product_images?: string[] | null
          requirements: string
          sample_video_url?: string | null
          status: string
          tags?: string[]
          title: string
          total_budget: number
          total_funded?: number | null
          total_paid_out?: number | null
          total_views_generated?: number | null
          updated_at?: string
        }
        Update: {
          brand?: string
          brand_id?: string
          cap_per_creator?: number
          created_at?: string
          creators_worked_with?: number | null
          current_budget?: number | null
          description?: string
          id?: string
          payment_rate?: number
          product_images?: string[] | null
          requirements?: string
          sample_video_url?: string | null
          status?: string
          tags?: string[]
          title?: string
          total_budget?: number
          total_funded?: number | null
          total_paid_out?: number | null
          total_views_generated?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          account_name: string | null
          account_number: string | null
          avatar_url: string | null
          bank_code: string | null
          bank_name: string | null
          bio: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          role: string
          updated_at: string
        }
        Insert: {
          account_name?: string | null
          account_number?: string | null
          avatar_url?: string | null
          bank_code?: string | null
          bank_name?: string | null
          bio?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          role?: string
          updated_at?: string
        }
        Update: {
          account_name?: string | null
          account_number?: string | null
          avatar_url?: string | null
          bank_code?: string | null
          bank_name?: string | null
          bio?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      view_history: {
        Row: {
          application_id: string
          created_at: string
          id: string
          opportunity_id: string
          recorded_at: string
          view_count: number
        }
        Insert: {
          application_id: string
          created_at?: string
          id?: string
          opportunity_id: string
          recorded_at?: string
          view_count?: number
        }
        Update: {
          application_id?: string
          created_at?: string
          id?: string
          opportunity_id?: string
          recorded_at?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "view_history_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "view_history_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_events: {
        Row: {
          created_at: string
          data: Json | null
          event_id: string
          event_type: string
          id: string
          processed_at: string
        }
        Insert: {
          created_at?: string
          data?: Json | null
          event_id: string
          event_type: string
          id?: string
          processed_at?: string
        }
        Update: {
          created_at?: string
          data?: Json | null
          event_id?: string
          event_type?: string
          id?: string
          processed_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
