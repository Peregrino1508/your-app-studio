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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      admin_notifications: {
        Row: {
          created_at: string
          id: string
          message: string
          payment_id: string | null
          read: boolean
          title: string
          type: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message: string
          payment_id?: string | null
          read?: boolean
          title: string
          type?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          payment_id?: string | null
          read?: boolean
          title?: string
          type?: string
          user_id?: string | null
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          created_at: string
          id: string
          key: string
          owner_id: string | null
          updated_at: string
          value: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          key: string
          owner_id?: string | null
          updated_at?: string
          value?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          key?: string
          owner_id?: string | null
          updated_at?: string
          value?: string | null
        }
        Relationships: []
      }
      channel_subscriptions: {
        Row: {
          channel_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          channel_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          channel_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "channel_subscriptions_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
        ]
      }
      channels: {
        Row: {
          avatar_url: string | null
          client_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          name: string
          subscriber_count: number | null
          updated_at: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          subscriber_count?: number | null
          updated_at?: string
          visibility?: string
        }
        Update: {
          avatar_url?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          subscriber_count?: number | null
          updated_at?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "channels_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_channels: {
        Row: {
          channel_id: string
          client_id: string
          created_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          channel_id: string
          client_id: string
          created_at?: string
          id?: string
        }
        Update: {
          channel_id?: string
          client_id?: string
          created_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_channels_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_channels_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          access_mode: string
          created_at: string
          created_by: string | null
          email: string
          id: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          access_mode?: string
          created_at?: string
          created_by?: string | null
          email: string
          id?: string
          name: string
          user_id: string
        }
        Update: {
          access_mode?: string
          created_at?: string
          created_by?: string | null
          email?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      data_transfers: {
        Row: {
          bytes_transferred: number
          created_at: string
          id: string
          user_id: string | null
          video_id: string | null
        }
        ComputedFields: never
        Insert: {
          bytes_transferred?: number
          created_at?: string
          id?: string
          user_id?: string | null
          video_id?: string | null
        }
        Update: {
          bytes_transferred?: number
          created_at?: string
          id?: string
          user_id?: string | null
          video_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "data_transfers_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      live_streams: {
        Row: {
          client_id: string | null
          created_at: string
          created_by: string | null
          id: string
          is_live: boolean
          title: string
          updated_at: string
          visibility: string
          youtube_video_id: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_live?: boolean
          title: string
          updated_at?: string
          visibility?: string
          youtube_video_id: string
        }
        Update: {
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_live?: boolean
          title?: string
          updated_at?: string
          visibility?: string
          youtube_video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_streams_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      mfa_settings: {
        Row: {
          created_at: string
          enrolled_at: string | null
          id: string
          is_enrolled: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enrolled_at?: string | null
          id?: string
          is_enrolled?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          enrolled_at?: string | null
          id?: string
          is_enrolled?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      mp_payments: {
        Row: {
          amount_cents: number
          created_at: string
          email: string
          expires_at: string | null
          id: string
          mp_payment_id: string | null
          mp_preference_id: string | null
          name: string
          paid_at: string | null
          plan_tier: string
          status: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string
          email: string
          expires_at?: string | null
          id?: string
          mp_payment_id?: string | null
          mp_preference_id?: string | null
          name: string
          paid_at?: string | null
          plan_tier: string
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          amount_cents?: number
          created_at?: string
          email?: string
          expires_at?: string | null
          id?: string
          mp_payment_id?: string | null
          mp_preference_id?: string | null
          name?: string
          paid_at?: string | null
          plan_tier?: string
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      mp_plans: {
        Row: {
          access_mode: string
          created_at: string
          duration_days: number
          id: string
          is_active: boolean
          name: string
          price_cents: number
          tier: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_mode?: string
          created_at?: string
          duration_days?: number
          id?: string
          is_active?: boolean
          name: string
          price_cents?: number
          tier: string
          updated_at?: string
        }
        Update: {
          access_mode?: string
          created_at?: string
          duration_days?: number
          id?: string
          is_active?: boolean
          name?: string
          price_cents?: number
          tier?: string
          updated_at?: string
        }
        Relationships: []
      }
      notification_settings: {
        Row: {
          created_at: string
          id: string
          new_video_notifications: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          new_video_notifications?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          new_video_notifications?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          address: string | null
          cep: string | null
          created_at: string
          first_name: string
          id: string
          last_name: string
          neighborhood: string | null
          phone: string | null
          state: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          cep?: string | null
          created_at?: string
          first_name: string
          id?: string
          last_name: string
          neighborhood?: string | null
          phone?: string | null
          state?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string | null
          cep?: string | null
          created_at?: string
          first_name?: string
          id?: string
          last_name?: string
          neighborhood?: string | null
          phone?: string | null
          state?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      seasons: {
        Row: {
          created_at: string
          id: string
          name: string | null
          season_number: number
          series_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name?: string | null
          season_number?: number
          series_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string | null
          season_number?: number
          series_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seasons_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "series"
            referencedColumns: ["id"]
          },
        ]
      }
      series: {
        Row: {
          channel_id: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          name: string
          thumbnail_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          channel_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          thumbnail_url?: string | null
          updated_at?: string
        }
        Update: {
          channel_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          thumbnail_url?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "series_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
        ]
      }
      smtp_settings: {
        Row: {
          created_at: string
          created_by: string | null
          encryption: string
          from_email: string
          from_name: string
          host: string
          id: string
          is_active: boolean
          password: string
          port: number
          updated_at: string
          username: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          encryption?: string
          from_email: string
          from_name?: string
          host: string
          id?: string
          is_active?: boolean
          password: string
          port?: number
          updated_at?: string
          username: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          encryption?: string
          from_email?: string
          from_name?: string
          host?: string
          id?: string
          is_active?: boolean
          password?: string
          port?: number
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      user_access_settings: {
        Row: {
          access_mode: string
          created_at: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          access_mode?: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          access_mode?: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_channels: {
        Row: {
          channel_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          channel_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          channel_id?: string
          created_at?: string
          id?: string
          user_id?: string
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
          role?: Database["public"]["Enums"]["app_role"]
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
      user_status: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          created_by_admin: string | null
          id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by_admin?: string | null
          id?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by_admin?: string | null
          id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      video_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          updated_at: string
          user_id: string
          video_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
          video_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_comments_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      video_reactions: {
        Row: {
          created_at: string
          id: string
          reaction_type: string
          updated_at: string
          user_id: string
          video_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          reaction_type: string
          updated_at?: string
          user_id: string
          video_id: string
        }
        Update: {
          created_at?: string
          id?: string
          reaction_type?: string
          updated_at?: string
          user_id?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_reactions_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      video_views: {
        Row: {
          created_at: string
          id: string
          session_id: string | null
          user_id: string | null
          video_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          session_id?: string | null
          user_id?: string | null
          video_id: string
        }
        Update: {
          created_at?: string
          id?: string
          session_id?: string | null
          user_id?: string | null
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_views_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      video_watch_time: {
        Row: {
          bytes_transferred: number
          created_at: string
          id: string
          session_id: string | null
          updated_at: string
          user_id: string | null
          video_id: string | null
          watch_seconds: number
        }
        ComputedFields: never
        Insert: {
          bytes_transferred?: number
          created_at?: string
          id?: string
          session_id?: string | null
          updated_at?: string
          user_id?: string | null
          video_id?: string | null
          watch_seconds?: number
        }
        Update: {
          bytes_transferred?: number
          created_at?: string
          id?: string
          session_id?: string | null
          updated_at?: string
          user_id?: string | null
          video_id?: string | null
          watch_seconds?: number
        }
        Relationships: [
          {
            foreignKeyName: "video_watch_time_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      videos: {
        Row: {
          category: string | null
          channel_avatar: string | null
          channel_id: string | null
          channel_name: string
          client_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          dislike_count: number | null
          duration: string | null
          episode_number: number | null
          file_size: number | null
          id: string
          like_count: number | null
          season_id: string | null
          series_id: string | null
          thumbnail: string
          title: string
          uploaded_at: string | null
          video_url: string
          view_count: number | null
          views: string | null
          visibility: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          channel_avatar?: string | null
          channel_id?: string | null
          channel_name?: string
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          dislike_count?: number | null
          duration?: string | null
          episode_number?: number | null
          file_size?: number | null
          id?: string
          like_count?: number | null
          season_id?: string | null
          series_id?: string | null
          thumbnail: string
          title: string
          uploaded_at?: string | null
          video_url: string
          view_count?: number | null
          views?: string | null
          visibility?: string
        }
        Update: {
          category?: string | null
          channel_avatar?: string | null
          channel_id?: string | null
          channel_name?: string
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          dislike_count?: number | null
          duration?: string | null
          episode_number?: number | null
          file_size?: number | null
          id?: string
          like_count?: number | null
          season_id?: string | null
          series_id?: string | null
          thumbnail?: string
          title?: string
          uploaded_at?: string | null
          video_url?: string
          view_count?: number | null
          views?: string | null
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "videos_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "videos_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "videos_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "videos_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "series"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_has_mfa: { Args: { p_user_id: string }; Returns: boolean }
      cleanup_old_video_views: {
        Args: { days_to_keep?: number }
        Returns: number
      }
      get_current_user_role: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["app_role"]
      }
      get_effective_branding: {
        Args: Record<PropertyKey, never>
        Returns: {
          key: string
          value: string
        }[]
      }
      get_estimated_total_transfer: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      get_total_bytes_by_watch_time: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      get_total_data_transferred: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      get_total_users_count: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      get_user_email_for_admin: { Args: { p_user_id: string }; Returns: string }
      get_user_owner: { Args: { _user_id: string }; Returns: string }
      get_video_comments: {
        Args: { p_video_id: string }
        Returns: {
          author_name: string
          content: string
          created_at: string
          id: string
          is_owner: boolean
          updated_at: string
          video_id: string
        }[]
      }
      get_video_view_stats: {
        Args: { p_video_id: string }
        Returns: {
          total_views: number
          unique_viewers: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_subadmin: { Args: { _user_id: string }; Returns: boolean }
      is_user_active: { Args: { p_user_id: string }; Returns: boolean }
      is_user_approved: { Args: { p_user_id: string }; Returns: boolean }
      subadmin_owns_user: {
        Args: { _target_user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user" | "subadmin"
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
      app_role: ["admin", "user", "subadmin"],
    },
  },
} as const
