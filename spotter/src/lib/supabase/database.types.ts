export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      admin_actions: {
        Row: {
          action: string
          admin_id: string | null
          created_at: string
          details: NonNullable<Json>
          id: string
          target_id: string | null
          target_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          admin_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target_id?: string | null
          target_user_id?: string | null
        }
        Update: {
          action?: string
          admin_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target_id?: string | null
          target_user_id?: string | null
        }
        Relationships: []
      }
      app_config: {
        Row: {
          auto_approve_photos: boolean
          free_daily_likes: number
          free_daily_superlikes: number
          id: number
          max_signups_per_minute: number
          premium_daily_superlikes: number
          show_demo_profiles: boolean
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          auto_approve_photos?: boolean
          free_daily_likes?: number
          free_daily_superlikes?: number
          id?: number
          max_signups_per_minute?: number
          premium_daily_superlikes?: number
          show_demo_profiles?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          auto_approve_photos?: boolean
          free_daily_likes?: number
          free_daily_superlikes?: number
          id?: number
          max_signups_per_minute?: number
          premium_daily_superlikes?: number
          show_demo_profiles?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'blocks_blocked_id_fkey'
            columns: ['blocked_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'blocks_blocker_id_fkey'
            columns: ['blocker_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      boosts: {
        Row: {
          ends_at: string
          id: string
          started_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ends_at: string
          id?: string
          started_at?: string
          user_id: string
        }
        Update: {
          ends_at?: string
          id?: string
          started_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'boosts_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      cities: {
        Row: {
          country_code: string
          country_name: string
          id: number
          label: string
          lat: number
          lng: number
          location: unknown
          name: string
          population: number
          region_code: string | null
          region_name: string | null
          search_name: string
        }
        ComputedFields: never
        Insert: {
          country_code: string
          country_name: string
          id: number
          label: string
          lat: number
          lng: number
          location?: unknown
          name: string
          population?: number
          region_code?: string | null
          region_name?: string | null
          search_name: string
        }
        Update: {
          country_code?: string
          country_name?: string
          id?: number
          label?: string
          lat?: number
          lng?: number
          location?: unknown
          name?: string
          population?: number
          region_code?: string | null
          region_name?: string | null
          search_name?: string
        }
        Relationships: []
      }
      interests: {
        Row: {
          category: string
          emoji: string
          id: string
          is_active: boolean
          label: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          category: string
          emoji: string
          id: string
          is_active?: boolean
          label: string
          sort_order?: number
        }
        Update: {
          category?: string
          emoji?: string
          id?: string
          is_active?: boolean
          label?: string
          sort_order?: number
        }
        Relationships: []
      }
      matches: {
        Row: {
          created_at: string
          id: string
          last_message_at: string | null
          last_message_preview: string | null
          last_message_sender: string | null
          unmatched_at: string | null
          unmatched_by: string | null
          user_a: string
          user_b: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_message_at?: string | null
          last_message_preview?: string | null
          last_message_sender?: string | null
          unmatched_at?: string | null
          unmatched_by?: string | null
          user_a: string
          user_b: string
        }
        Update: {
          created_at?: string
          id?: string
          last_message_at?: string | null
          last_message_preview?: string | null
          last_message_sender?: string | null
          unmatched_at?: string | null
          unmatched_by?: string | null
          user_a?: string
          user_b?: string
        }
        Relationships: [
          {
            foreignKeyName: 'matches_unmatched_by_fkey'
            columns: ['unmatched_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'matches_user_a_fkey'
            columns: ['user_a']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'matches_user_b_fkey'
            columns: ['user_b']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      message_reactions: {
        Row: {
          created_at: string
          emoji: string
          message_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji: string
          message_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          message_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'message_reactions_message_id_fkey'
            columns: ['message_id']
            isOneToOne: false
            referencedRelation: 'messages'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'message_reactions_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      messages: {
        Row: {
          body: string | null
          context: Json | null
          created_at: string
          id: string
          image_height: number | null
          image_path: string | null
          image_width: number | null
          kind: string
          match_id: string
          read_at: string | null
          sender_id: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          context?: Json | null
          created_at?: string
          id?: string
          image_height?: number | null
          image_path?: string | null
          image_width?: number | null
          kind?: string
          match_id: string
          read_at?: string | null
          sender_id?: string | null
        }
        Update: {
          body?: string | null
          context?: Json | null
          created_at?: string
          id?: string
          image_height?: number | null
          image_path?: string | null
          image_width?: number | null
          kind?: string
          match_id?: string
          read_at?: string | null
          sender_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'messages_match_id_fkey'
            columns: ['match_id']
            isOneToOne: false
            referencedRelation: 'matches'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'messages_sender_id_fkey'
            columns: ['sender_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      notifications: {
        Row: {
          actor_id: string | null
          count: number
          created_at: string
          data: NonNullable<Json>
          email_claimed_at: string | null
          email_status: string
          emailed_at: string | null
          id: string
          match_id: string | null
          read_at: string | null
          type: Database['public']['Enums']['notification_type']
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          count?: number
          created_at?: string
          data?: NonNullable<Json>
          email_claimed_at?: string | null
          email_status?: string
          emailed_at?: string | null
          id?: string
          match_id?: string | null
          read_at?: string | null
          type: Database['public']['Enums']['notification_type']
          updated_at?: string
          user_id: string
        }
        Update: {
          actor_id?: string | null
          count?: number
          created_at?: string
          data?: NonNullable<Json>
          email_claimed_at?: string | null
          email_status?: string
          emailed_at?: string | null
          id?: string
          match_id?: string | null
          read_at?: string | null
          type?: Database['public']['Enums']['notification_type']
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'notifications_actor_id_fkey'
            columns: ['actor_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'notifications_match_id_fkey'
            columns: ['match_id']
            isOneToOne: false
            referencedRelation: 'matches'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'notifications_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      photos: {
        Row: {
          blur_data_url: string
          created_at: string
          height: number
          id: string
          path: string
          position: number
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database['public']['Enums']['photo_status']
          thumb_path: string
          user_id: string
          width: number
        }
        ComputedFields: never
        Insert: {
          blur_data_url: string
          created_at?: string
          height: number
          id?: string
          path: string
          position: number
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database['public']['Enums']['photo_status']
          thumb_path: string
          user_id: string
          width: number
        }
        Update: {
          blur_data_url?: string
          created_at?: string
          height?: number
          id?: string
          path?: string
          position?: number
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database['public']['Enums']['photo_status']
          thumb_path?: string
          user_id?: string
          width?: number
        }
        Relationships: [
          {
            foreignKeyName: 'photos_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      profile_prompts: {
        Row: {
          answer: string
          created_at: string
          position: number
          prompt_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answer: string
          created_at?: string
          position: number
          prompt_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          answer?: string
          created_at?: string
          position?: number
          prompt_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'profile_prompts_prompt_id_fkey'
            columns: ['prompt_id']
            isOneToOne: false
            referencedRelation: 'prompts'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'profile_prompts_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      profiles: {
        Row: {
          birthdate: string | null
          boost_ends_at: string | null
          city_id: number | null
          city_label: string | null
          created_at: string
          display_name: string | null
          distance_unit: string
          email_on_match: boolean
          email_on_message: boolean
          first_match_seen_at: string | null
          gender: Database['public']['Enums']['gender'] | null
          gender_identity: string | null
          guidelines_accepted_at: string | null
          height_cm: number | null
          hidden_pending_review: boolean
          id: string
          interests: string[]
          is_demo: boolean
          job_title: string | null
          last_active_at: string
          location: unknown
          onboarded_at: string | null
          pref_age_max: number
          pref_age_min: number
          pref_distance_km: number
          pref_interests: string[]
          pref_levels: Database['public']['Enums']['training_level'][]
          pref_min_sync: number
          pref_shared_rest: boolean
          pref_styles: string[]
          pref_windows: Database['public']['Enums']['training_window'][]
          premium_comp_until: string | null
          prompt_ids: string[]
          prompt_terms: string[]
          role: Database['public']['Enums']['app_role']
          show_me: Database['public']['Enums']['gender'][]
          split: Database['public']['Enums']['training_focus'][]
          status: Database['public']['Enums']['profile_status']
          status_reason: string | null
          suspended_until: string | null
          train_level: Database['public']['Enums']['training_level'] | null
          train_styles: string[]
          train_window: Database['public']['Enums']['training_window'] | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          birthdate?: string | null
          boost_ends_at?: string | null
          city_id?: number | null
          city_label?: string | null
          created_at?: string
          display_name?: string | null
          distance_unit?: string
          email_on_match?: boolean
          email_on_message?: boolean
          first_match_seen_at?: string | null
          gender?: Database['public']['Enums']['gender'] | null
          gender_identity?: string | null
          guidelines_accepted_at?: string | null
          height_cm?: number | null
          hidden_pending_review?: boolean
          id: string
          interests?: string[]
          is_demo?: boolean
          job_title?: string | null
          last_active_at?: string
          location?: unknown
          onboarded_at?: string | null
          pref_age_max?: number
          pref_age_min?: number
          pref_distance_km?: number
          pref_interests?: string[]
          pref_levels?: Database['public']['Enums']['training_level'][]
          pref_min_sync?: number
          pref_shared_rest?: boolean
          pref_styles?: string[]
          pref_windows?: Database['public']['Enums']['training_window'][]
          premium_comp_until?: string | null
          prompt_ids?: string[]
          prompt_terms?: string[]
          role?: Database['public']['Enums']['app_role']
          show_me?: Database['public']['Enums']['gender'][]
          split?: Database['public']['Enums']['training_focus'][]
          status?: Database['public']['Enums']['profile_status']
          status_reason?: string | null
          suspended_until?: string | null
          train_level?: Database['public']['Enums']['training_level'] | null
          train_styles?: string[]
          train_window?: Database['public']['Enums']['training_window'] | null
          updated_at?: string
        }
        Update: {
          birthdate?: string | null
          boost_ends_at?: string | null
          city_id?: number | null
          city_label?: string | null
          created_at?: string
          display_name?: string | null
          distance_unit?: string
          email_on_match?: boolean
          email_on_message?: boolean
          first_match_seen_at?: string | null
          gender?: Database['public']['Enums']['gender'] | null
          gender_identity?: string | null
          guidelines_accepted_at?: string | null
          height_cm?: number | null
          hidden_pending_review?: boolean
          id?: string
          interests?: string[]
          is_demo?: boolean
          job_title?: string | null
          last_active_at?: string
          location?: unknown
          onboarded_at?: string | null
          pref_age_max?: number
          pref_age_min?: number
          pref_distance_km?: number
          pref_interests?: string[]
          pref_levels?: Database['public']['Enums']['training_level'][]
          pref_min_sync?: number
          pref_shared_rest?: boolean
          pref_styles?: string[]
          pref_windows?: Database['public']['Enums']['training_window'][]
          premium_comp_until?: string | null
          prompt_ids?: string[]
          prompt_terms?: string[]
          role?: Database['public']['Enums']['app_role']
          show_me?: Database['public']['Enums']['gender'][]
          split?: Database['public']['Enums']['training_focus'][]
          status?: Database['public']['Enums']['profile_status']
          status_reason?: string | null
          suspended_until?: string | null
          train_level?: Database['public']['Enums']['training_level'] | null
          train_styles?: string[]
          train_window?: Database['public']['Enums']['training_window'] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'profiles_city_id_fkey'
            columns: ['city_id']
            isOneToOne: false
            referencedRelation: 'cities'
            referencedColumns: ['id']
          },
        ]
      }
      prompts: {
        Row: {
          body: string
          category: string
          id: string
          is_active: boolean
          placeholder: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          body: string
          category: string
          id: string
          is_active?: boolean
          placeholder?: string
          sort_order?: number
        }
        Update: {
          body?: string
          category?: string
          id?: string
          is_active?: boolean
          placeholder?: string
          sort_order?: number
        }
        Relationships: []
      }
      reports: {
        Row: {
          action_taken: string | null
          created_at: string
          details: string | null
          evidence: NonNullable<Json>
          id: string
          match_id: string | null
          message_id: string | null
          photo_id: string | null
          reason: Database['public']['Enums']['report_reason']
          reported_id: string | null
          reported_snapshot: NonNullable<Json>
          reporter_id: string | null
          resolution_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          source: string
          status: Database['public']['Enums']['report_status']
        }
        ComputedFields: never
        Insert: {
          action_taken?: string | null
          created_at?: string
          details?: string | null
          evidence?: NonNullable<Json>
          id?: string
          match_id?: string | null
          message_id?: string | null
          photo_id?: string | null
          reason: Database['public']['Enums']['report_reason']
          reported_id?: string | null
          reported_snapshot?: NonNullable<Json>
          reporter_id?: string | null
          resolution_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source: string
          status?: Database['public']['Enums']['report_status']
        }
        Update: {
          action_taken?: string | null
          created_at?: string
          details?: string | null
          evidence?: NonNullable<Json>
          id?: string
          match_id?: string | null
          message_id?: string | null
          photo_id?: string | null
          reason?: Database['public']['Enums']['report_reason']
          reported_id?: string | null
          reported_snapshot?: NonNullable<Json>
          reporter_id?: string | null
          resolution_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source?: string
          status?: Database['public']['Enums']['report_status']
        }
        Relationships: [
          {
            foreignKeyName: 'reports_match_id_fkey'
            columns: ['match_id']
            isOneToOne: false
            referencedRelation: 'matches'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'reports_message_id_fkey'
            columns: ['message_id']
            isOneToOne: false
            referencedRelation: 'messages'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'reports_photo_id_fkey'
            columns: ['photo_id']
            isOneToOne: false
            referencedRelation: 'photos'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'reports_reported_id_fkey'
            columns: ['reported_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'reports_reporter_id_fkey'
            columns: ['reporter_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      subscriptions: {
        Row: {
          amount_cents: number | null
          billing_interval: string | null
          cancel_at_period_end: boolean
          canceled_at: string | null
          created_at: string
          currency: string | null
          current_period_end: string | null
          first_paid_at: string | null
          interval_count: number | null
          plan: string | null
          price_id: string | null
          status: string | null
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents?: number | null
          billing_interval?: string | null
          cancel_at_period_end?: boolean
          canceled_at?: string | null
          created_at?: string
          currency?: string | null
          current_period_end?: string | null
          first_paid_at?: string | null
          interval_count?: number | null
          plan?: string | null
          price_id?: string | null
          status?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_cents?: number | null
          billing_interval?: string | null
          cancel_at_period_end?: boolean
          canceled_at?: string | null
          created_at?: string
          currency?: string | null
          current_period_end?: string | null
          first_paid_at?: string | null
          interval_count?: number | null
          plan?: string | null
          price_id?: string | null
          status?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'subscriptions_user_id_fkey'
            columns: ['user_id']
            isOneToOne: true
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      swipes: {
        Row: {
          action: Database['public']['Enums']['swipe_action']
          comment: string | null
          created_at: string
          liked_photo_id: string | null
          liked_prompt_id: string | null
          liked_snapshot: Json | null
          swiper_id: string
          target_id: string
        }
        ComputedFields: never
        Insert: {
          action: Database['public']['Enums']['swipe_action']
          comment?: string | null
          created_at?: string
          liked_photo_id?: string | null
          liked_prompt_id?: string | null
          liked_snapshot?: Json | null
          swiper_id: string
          target_id: string
        }
        Update: {
          action?: Database['public']['Enums']['swipe_action']
          comment?: string | null
          created_at?: string
          liked_photo_id?: string | null
          liked_prompt_id?: string | null
          liked_snapshot?: Json | null
          swiper_id?: string
          target_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'swipes_liked_photo_id_fkey'
            columns: ['liked_photo_id']
            isOneToOne: false
            referencedRelation: 'photos'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'swipes_liked_prompt_id_fkey'
            columns: ['liked_prompt_id']
            isOneToOne: false
            referencedRelation: 'prompts'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'swipes_swiper_id_fkey'
            columns: ['swiper_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'swipes_target_id_fkey'
            columns: ['target_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      training_styles: {
        Row: {
          emoji: string
          id: string
          is_active: boolean
          label: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          emoji: string
          id: string
          is_active?: boolean
          label: string
          sort_order?: number
        }
        Update: {
          emoji?: string
          id?: string
          is_active?: boolean
          label?: string
          sort_order?: number
        }
        Relationships: []
      }
      user_activity: {
        Row: {
          day: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          day?: string
          user_id: string
        }
        Update: {
          day?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'user_activity_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      ack_first_match_safety: { Args: Record<PropertyKey, never>; Returns: undefined }
      activate_boost: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_get_user: { Args: { p_user: string }; Returns: Json }
      admin_grant_premium: { Args: { p_days: number; p_user: string }; Returns: string }
      admin_metrics: { Args: { p_days?: number }; Returns: Json }
      admin_photo_queue: { Args: { p_limit?: number }; Returns: Json }
      admin_reports: {
        Args: { p_limit?: number; p_status?: Database['public']['Enums']['report_status'] }
        Returns: Json
      }
      admin_resolve_report: {
        Args: {
          p_action: string
          p_note?: string
          p_report_id: string
          p_status: Database['public']['Enums']['report_status']
        }
        Returns: undefined
      }
      admin_review_photo: { Args: { p_approve: boolean; p_photo_id: string; p_reason?: string }; Returns: Json }
      admin_search_users: {
        Args: {
          p_limit?: number
          p_offset?: number
          p_query?: string
          p_status?: Database['public']['Enums']['profile_status']
        }
        Returns: Json
      }
      admin_set_user_status: {
        Args: { p_action: string; p_days?: number; p_reason: string; p_user: string }
        Returns: Json
      }
      admin_update_config: {
        Args: { p_config: Json }
        Returns: {
          auto_approve_photos: boolean
          free_daily_likes: number
          free_daily_superlikes: number
          id: number
          max_signups_per_minute: number
          premium_daily_superlikes: number
          show_demo_profiles: boolean
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: '*'
          to: 'app_config'
          isOneToOne: true
          isSetofReturn: false
        }
      }
      assert_clean_opener: { Args: { p_text: string }; Returns: undefined }
      assert_clean_profile_text: { Args: { p_text: string }; Returns: undefined }
      block_user: { Args: { p_target: string }; Returns: undefined }
      can_read_chat_object: { Args: { p_name: string }; Returns: boolean }
      can_read_review_object: { Args: { p_name: string }; Returns: boolean }
      can_view_profile: { Args: { p_target: string }; Returns: boolean }
      claim_email_notifications: { Args: { p_limit?: number }; Returns: Json }
      compat_breakdown: {
        Args: {
          a_interests: string[]
          a_prompt_ids: string[]
          a_split: Database['public']['Enums']['training_focus'][]
          a_styles: string[]
          a_terms: string[]
          a_window: Database['public']['Enums']['training_window']
          b_interests: string[]
          b_prompt_ids: string[]
          b_split: Database['public']['Enums']['training_focus'][]
          b_styles: string[]
          b_terms: string[]
          b_window: Database['public']['Enums']['training_window']
        }
        Returns: Json
      }
      complete_onboarding: { Args: Record<PropertyKey, never>; Returns: string }
      contains_contact_info: { Args: { p_text: string }; Returns: boolean }
      contains_link: { Args: { p_text: string }; Returns: boolean }
      delete_photo: { Args: { p_photo_id: string }; Returns: Json }
      discover_profiles: { Args: { p_exclude?: string[]; p_limit?: number }; Returns: Json }
      finish_email_notification: { Args: { p_id: string; p_status: string }; Returns: undefined }
      focus_groups: { Args: { p_focus: Database['public']['Enums']['training_focus'] }; Returns: string[] }
      forget_stripe_event: { Args: { p_event_id: string }; Returns: undefined }
      get_entitlements: { Args: Record<PropertyKey, never>; Returns: Json }
      get_like_count: { Args: Record<PropertyKey, never>; Returns: number }
      get_likes_received: { Args: { p_limit?: number }; Returns: Json }
      get_match: { Args: { p_match_id: string }; Returns: Json }
      get_matches: { Args: Record<PropertyKey, never>; Returns: Json }
      get_notifications: { Args: { p_limit?: number }; Returns: Json }
      get_onboarding_state: { Args: Record<PropertyKey, never>; Returns: Json }
      get_profile: { Args: { p_user: string }; Returns: Json }
      get_unread_counts: { Args: Record<PropertyKey, never>; Returns: Json }
      has_blocked_terms: { Args: { p_kinds: string[]; p_text: string }; Returns: boolean }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_blocked_pair: { Args: { p_a: string; p_b: string }; Returns: boolean }
      is_match_participant: { Args: { p_match_id: string }; Returns: boolean }
      is_premium: { Args: { p_user: string }; Returns: boolean }
      mark_notifications_read: { Args: { p_ids?: string[] }; Returns: number }
      mark_read: { Args: { p_match_id: string }; Returns: number }
      moderation_text: { Args: { p_text: string }; Returns: string }
      nearest_city: {
        Args: { p_lat: number; p_lng: number }
        Returns: {
          country_name: string
          id: number
          label: string
          population: number
          region_name: string
        }[]
      }
      rate_limit_hit: { Args: { p_bucket: string; p_max: number; p_window_seconds: number }; Returns: boolean }
      react_to_message: { Args: { p_emoji?: string; p_message_id: string }; Returns: undefined }
      realtime_topic_allowed: { Args: { p_publish: boolean; p_topic: string }; Returns: boolean }
      record_stripe_event: { Args: { p_event_id: string; p_type: string }; Returns: boolean }
      register_photo: {
        Args: {
          p_blur: string
          p_force_status?: Database['public']['Enums']['photo_status']
          p_height: number
          p_path: string
          p_thumb_path: string
          p_user: string
          p_width: number
        }
        Returns: {
          blur_data_url: string
          created_at: string
          height: number
          id: string
          path: string
          position: number
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database['public']['Enums']['photo_status']
          thumb_path: string
          user_id: string
          width: number
        }
        SetofOptions: {
          from: '*'
          to: 'photos'
          isOneToOne: true
          isSetofReturn: false
        }
      }
      reorder_photos: { Args: { p_photo_ids: string[] }; Returns: undefined }
      report_user: {
        Args: {
          p_details?: string
          p_match_id?: string
          p_message_id?: string
          p_photo_id?: string
          p_prompt_id?: string
          p_reason: Database['public']['Enums']['report_reason']
          p_source?: string
          p_target: string
        }
        Returns: string
      }
      rewind_last_swipe: { Args: Record<PropertyKey, never>; Returns: Json }
      save_basics: { Args: { p_birthdate: string; p_display_name: string }; Returns: string }
      save_identity: {
        Args: {
          p_gender: Database['public']['Enums']['gender']
          p_gender_identity: string
          p_show_me: Database['public']['Enums']['gender'][]
        }
        Returns: undefined
      }
      search_cities: {
        Args: { p_limit?: number; p_query: string }
        Returns: {
          country_name: string
          id: number
          label: string
          population: number
          region_name: string
        }[]
      }
      send_message: {
        Args: {
          p_body?: string
          p_image_height?: number
          p_image_path?: string
          p_image_width?: number
          p_match_id: string
        }
        Returns: Json
      }
      set_birthdate: { Args: { p_birthdate: string }; Returns: string }
      set_email_preference: { Args: { p_enabled: boolean; p_kind: string; p_user: string }; Returns: undefined }
      set_interests: { Args: { p_height_cm?: number; p_interests: string[]; p_job_title?: string }; Returns: undefined }
      set_location: { Args: { p_city_id: number }; Returns: string }
      set_paused: { Args: { p_paused: boolean }; Returns: string }
      set_prompts: { Args: { p_answers: Json }; Returns: undefined }
      set_stripe_customer: { Args: { p_customer: string; p_user: string }; Returns: undefined }
      set_training: {
        Args: {
          p_level: Database['public']['Enums']['training_level']
          p_split: Database['public']['Enums']['training_focus'][]
          p_styles: string[]
          p_window: Database['public']['Enums']['training_window']
        }
        Returns: undefined
      }
      swipe: {
        Args: {
          p_action: Database['public']['Enums']['swipe_action']
          p_comment?: string
          p_photo_id?: string
          p_prompt_id?: string
          p_target: string
        }
        Returns: Json
      }
      touch_activity: { Args: Record<PropertyKey, never>; Returns: undefined }
      try_uuid: { Args: { p_text: string }; Returns: string }
      unmatch: { Args: { p_match_id: string }; Returns: undefined }
      upsert_subscription: {
        Args: {
          p_amount_cents?: number
          p_cancel_at_period_end?: boolean
          p_canceled_at?: string
          p_currency?: string
          p_customer: string
          p_interval?: string
          p_interval_count?: number
          p_period_end?: string
          p_plan?: string
          p_price?: string
          p_status: string
          p_subscription: string
          p_user: string
        }
        Returns: undefined
      }
      user_for_stripe_customer: { Args: { p_customer: string }; Returns: string }
      window_index: { Args: { p_window: Database['public']['Enums']['training_window'] }; Returns: number }
    }
    Enums: {
      app_role: 'user' | 'admin'
      gender: 'woman' | 'man' | 'nonbinary'
      notification_type:
        'match' | 'message' | 'like' | 'superlike' | 'photo_approved' | 'photo_rejected' | 'account' | 'premium'
      photo_status: 'pending' | 'approved' | 'rejected'
      profile_status: 'onboarding' | 'active' | 'paused' | 'suspended' | 'banned'
      report_reason:
        | 'fake_profile'
        | 'underage'
        | 'harassment'
        | 'inappropriate_content'
        | 'spam_scam'
        | 'hate_speech'
        | 'offline_behavior'
        | 'other'
      report_status: 'open' | 'actioned' | 'dismissed'
      swipe_action: 'pass' | 'like' | 'superlike'
      training_focus:
        | 'rest'
        | 'push'
        | 'pull'
        | 'legs'
        | 'upper'
        | 'lower'
        | 'full_body'
        | 'chest'
        | 'back'
        | 'shoulders'
        | 'arms'
        | 'glutes'
        | 'core'
        | 'cardio'
        | 'hiit'
        | 'run'
        | 'mobility'
        | 'sport'
        | 'skill'
      training_level: 'new' | 'consistent' | 'advanced' | 'competitor'
      training_window: 'early' | 'morning' | 'midday' | 'afternoon' | 'evening' | 'late'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    keyof (DefaultSchema['Tables'] & DefaultSchema['Views']) | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ['user', 'admin'],
      gender: ['woman', 'man', 'nonbinary'],
      notification_type: [
        'match',
        'message',
        'like',
        'superlike',
        'photo_approved',
        'photo_rejected',
        'account',
        'premium',
      ],
      photo_status: ['pending', 'approved', 'rejected'],
      profile_status: ['onboarding', 'active', 'paused', 'suspended', 'banned'],
      report_reason: [
        'fake_profile',
        'underage',
        'harassment',
        'inappropriate_content',
        'spam_scam',
        'hate_speech',
        'offline_behavior',
        'other',
      ],
      report_status: ['open', 'actioned', 'dismissed'],
      swipe_action: ['pass', 'like', 'superlike'],
      training_focus: [
        'rest',
        'push',
        'pull',
        'legs',
        'upper',
        'lower',
        'full_body',
        'chest',
        'back',
        'shoulders',
        'arms',
        'glutes',
        'core',
        'cardio',
        'hiit',
        'run',
        'mobility',
        'sport',
        'skill',
      ],
      training_level: ['new', 'consistent', 'advanced', 'competitor'],
      training_window: ['early', 'morning', 'midday', 'afternoon', 'evening', 'late'],
    },
  },
} as const
