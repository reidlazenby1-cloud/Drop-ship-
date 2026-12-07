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
          free_weekly_stars: number
          id: number
          max_signups_per_minute: number
          plus_weekly_stars: number
          select_weekly_stars: number
          show_demo_profiles: boolean
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          auto_approve_photos?: boolean
          free_daily_likes?: number
          free_weekly_stars?: number
          id?: number
          max_signups_per_minute?: number
          plus_weekly_stars?: number
          select_weekly_stars?: number
          show_demo_profiles?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          auto_approve_photos?: boolean
          free_daily_likes?: number
          free_weekly_stars?: number
          id?: number
          max_signups_per_minute?: number
          plus_weekly_stars?: number
          select_weekly_stars?: number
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
          source: string
          started_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ends_at: string
          id?: string
          source?: string
          started_at?: string
          user_id: string
        }
        Update: {
          ends_at?: string
          id?: string
          source?: string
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
      credit_ledger: {
        Row: {
          created_at: string
          delta: number
          id: number
          kind: string
          reason: string
          ref: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delta: number
          id?: never
          kind: string
          reason: string
          ref?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          delta?: number
          id?: never
          kind?: string
          reason?: string
          ref?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'credit_ledger_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      daily_picks: {
        Row: {
          created_at: string
          day: string
          position: number
          score: number
          target_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day: string
          position: number
          score: number
          target_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          day?: string
          position?: number
          score?: number
          target_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'daily_picks_target_id_fkey'
            columns: ['target_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'daily_picks_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      events: {
        Row: {
          created_at: string
          id: number
          name: string
          props: NonNullable<Json>
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          name: string
          props?: NonNullable<Json>
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: never
          name?: string
          props?: NonNullable<Json>
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'events_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      experiments: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          name: string
          notes: string | null
          updated_at: string
          variants: string[]
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          name: string
          notes?: string | null
          updated_at?: string
          variants: string[]
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          name?: string
          notes?: string | null
          updated_at?: string
          variants?: string[]
        }
        Relationships: []
      }
      impressions: {
        Row: {
          explore: boolean
          id: number
          model: string
          position: number
          rank: number | null
          score: number | null
          shown_at: string
          source: string
          target_id: string
          viewer_id: string
        }
        ComputedFields: never
        Insert: {
          explore?: boolean
          id?: never
          model?: string
          position: number
          rank?: number | null
          score?: number | null
          shown_at?: string
          source?: string
          target_id: string
          viewer_id: string
        }
        Update: {
          explore?: boolean
          id?: never
          model?: string
          position?: number
          rank?: number | null
          score?: number | null
          shown_at?: string
          source?: string
          target_id?: string
          viewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'impressions_target_id_fkey'
            columns: ['target_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'impressions_viewer_id_fkey'
            columns: ['viewer_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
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
      lifecycle_preferences: {
        Row: {
          likes_digest: boolean
          picks_push: boolean
          reminders: boolean
          updated_at: string
          user_id: string
          winback_email: boolean
        }
        ComputedFields: never
        Insert: {
          likes_digest?: boolean
          picks_push?: boolean
          reminders?: boolean
          updated_at?: string
          user_id: string
          winback_email?: boolean
        }
        Update: {
          likes_digest?: boolean
          picks_push?: boolean
          reminders?: boolean
          updated_at?: string
          user_id?: string
          winback_email?: boolean
        }
        Relationships: [
          {
            foreignKeyName: 'lifecycle_preferences_user_id_fkey'
            columns: ['user_id']
            isOneToOne: true
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      lifecycle_sends: {
        Row: {
          channel: string
          data: NonNullable<Json>
          error: string | null
          finished_at: string | null
          id: string
          kind: string
          local_date: string
          ref: string
          sent_at: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          channel: string
          data?: NonNullable<Json>
          error?: string | null
          finished_at?: string | null
          id?: string
          kind: string
          local_date: string
          ref: string
          sent_at?: string
          status?: string
          user_id: string
        }
        Update: {
          channel?: string
          data?: NonNullable<Json>
          error?: string | null
          finished_at?: string | null
          id?: string
          kind?: string
          local_date?: string
          ref?: string
          sent_at?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'lifecycle_sends_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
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
          risk_flags: string[]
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
          risk_flags?: string[]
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
          risk_flags?: string[]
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
      moderation_statements: {
        Row: {
          automated_decision: boolean
          automated_detection: boolean
          category: string
          created_at: string
          created_by: string | null
          decision: string
          ends_at: string | null
          facts: string
          ground: string
          ground_detail: string
          id: string
          related_id: string | null
          scope: string
          source: string
          summary: string
          user_id: string
          visible_at: string | null
        }
        ComputedFields: never
        Insert: {
          automated_decision?: boolean
          automated_detection?: boolean
          category: string
          created_at?: string
          created_by?: string | null
          decision: string
          ends_at?: string | null
          facts: string
          ground?: string
          ground_detail: string
          id?: string
          related_id?: string | null
          scope: string
          source: string
          summary: string
          user_id: string
          visible_at?: string | null
        }
        Update: {
          automated_decision?: boolean
          automated_detection?: boolean
          category?: string
          created_at?: string
          created_by?: string | null
          decision?: string
          ends_at?: string | null
          facts?: string
          ground?: string
          ground_detail?: string
          id?: string
          related_id?: string | null
          scope?: string
          source?: string
          summary?: string
          user_id?: string
          visible_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'moderation_statements_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'moderation_statements_user_id_fkey'
            columns: ['user_id']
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
          push_claimed_at: string | null
          push_status: string
          pushed_at: string | null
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
          push_claimed_at?: string | null
          push_status?: string
          pushed_at?: string | null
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
          push_claimed_at?: string | null
          push_status?: string
          pushed_at?: string | null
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
      onboarding_progress: {
        Row: {
          created_at: string
          draft: NonNullable<Json>
          furthest: string
          reached: NonNullable<Json>
          step: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          draft?: NonNullable<Json>
          furthest: string
          reached?: NonNullable<Json>
          step: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          draft?: NonNullable<Json>
          furthest?: string
          reached?: NonNullable<Json>
          step?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'onboarding_progress_user_id_fkey'
            columns: ['user_id']
            isOneToOne: true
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
          drinking: Database['public']['Enums']['habit'] | null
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
          kids: Database['public']['Enums']['kids_plan'] | null
          last_active_at: string
          location: unknown
          looking_for: Database['public']['Enums']['relationship_goal'] | null
          onboarded_at: string | null
          pref_age_max: number
          pref_age_min: number
          pref_distance_km: number
          pref_drinking: Database['public']['Enums']['habit'][]
          pref_goals: Database['public']['Enums']['relationship_goal'][]
          pref_interests: string[]
          pref_kids: Database['public']['Enums']['kids_plan'][]
          pref_min_match: number
          pref_smoking: Database['public']['Enums']['habit'][]
          pref_verified_only: boolean
          premium_comp_until: string | null
          prompt_ids: string[]
          prompt_terms: string[]
          push_on_like: boolean
          push_on_match: boolean
          push_on_message: boolean
          role: Database['public']['Enums']['app_role']
          show_me: Database['public']['Enums']['gender'][]
          smoking: Database['public']['Enums']['habit'] | null
          status: Database['public']['Enums']['profile_status']
          status_reason: string | null
          suspended_until: string | null
          updated_at: string
          verified_at: string | null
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
          drinking?: Database['public']['Enums']['habit'] | null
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
          kids?: Database['public']['Enums']['kids_plan'] | null
          last_active_at?: string
          location?: unknown
          looking_for?: Database['public']['Enums']['relationship_goal'] | null
          onboarded_at?: string | null
          pref_age_max?: number
          pref_age_min?: number
          pref_distance_km?: number
          pref_drinking?: Database['public']['Enums']['habit'][]
          pref_goals?: Database['public']['Enums']['relationship_goal'][]
          pref_interests?: string[]
          pref_kids?: Database['public']['Enums']['kids_plan'][]
          pref_min_match?: number
          pref_smoking?: Database['public']['Enums']['habit'][]
          pref_verified_only?: boolean
          premium_comp_until?: string | null
          prompt_ids?: string[]
          prompt_terms?: string[]
          push_on_like?: boolean
          push_on_match?: boolean
          push_on_message?: boolean
          role?: Database['public']['Enums']['app_role']
          show_me?: Database['public']['Enums']['gender'][]
          smoking?: Database['public']['Enums']['habit'] | null
          status?: Database['public']['Enums']['profile_status']
          status_reason?: string | null
          suspended_until?: string | null
          updated_at?: string
          verified_at?: string | null
        }
        Update: {
          birthdate?: string | null
          boost_ends_at?: string | null
          city_id?: number | null
          city_label?: string | null
          created_at?: string
          display_name?: string | null
          distance_unit?: string
          drinking?: Database['public']['Enums']['habit'] | null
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
          kids?: Database['public']['Enums']['kids_plan'] | null
          last_active_at?: string
          location?: unknown
          looking_for?: Database['public']['Enums']['relationship_goal'] | null
          onboarded_at?: string | null
          pref_age_max?: number
          pref_age_min?: number
          pref_distance_km?: number
          pref_drinking?: Database['public']['Enums']['habit'][]
          pref_goals?: Database['public']['Enums']['relationship_goal'][]
          pref_interests?: string[]
          pref_kids?: Database['public']['Enums']['kids_plan'][]
          pref_min_match?: number
          pref_smoking?: Database['public']['Enums']['habit'][]
          pref_verified_only?: boolean
          premium_comp_until?: string | null
          prompt_ids?: string[]
          prompt_terms?: string[]
          push_on_like?: boolean
          push_on_match?: boolean
          push_on_message?: boolean
          role?: Database['public']['Enums']['app_role']
          show_me?: Database['public']['Enums']['gender'][]
          smoking?: Database['public']['Enums']['habit'] | null
          status?: Database['public']['Enums']['profile_status']
          status_reason?: string | null
          suspended_until?: string | null
          updated_at?: string
          verified_at?: string | null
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
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          failures: number
          id: string
          last_seen_at: string
          last_success_at: string | null
          p256dh: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          failures?: number
          id?: string
          last_seen_at?: string
          last_success_at?: string | null
          p256dh: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          failures?: number
          id?: string
          last_seen_at?: string
          last_success_at?: string | null
          p256dh?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'push_subscriptions_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      referral_codes: {
        Row: {
          code: string
          created_at: string
          open_count: number
          show_photo: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          open_count?: number
          show_photo?: boolean
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          open_count?: number
          show_photo?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'referral_codes_user_id_fkey'
            columns: ['user_id']
            isOneToOne: true
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      referrals: {
        Row: {
          boost_reward_at: string | null
          code: string
          id: string
          invitee_email_hash: string | null
          invitee_id: string | null
          invitee_reward_at: string | null
          inviter_id: string | null
          inviter_reward_at: string | null
          joined_at: string
          qualified_at: string | null
          reversed_at: string | null
          status: string
          status_reason: string | null
        }
        ComputedFields: never
        Insert: {
          boost_reward_at?: string | null
          code: string
          id?: string
          invitee_email_hash?: string | null
          invitee_id?: string | null
          invitee_reward_at?: string | null
          inviter_id?: string | null
          inviter_reward_at?: string | null
          joined_at?: string
          qualified_at?: string | null
          reversed_at?: string | null
          status?: string
          status_reason?: string | null
        }
        Update: {
          boost_reward_at?: string | null
          code?: string
          id?: string
          invitee_email_hash?: string | null
          invitee_id?: string | null
          invitee_reward_at?: string | null
          inviter_id?: string | null
          inviter_reward_at?: string | null
          joined_at?: string
          qualified_at?: string | null
          reversed_at?: string | null
          status?: string
          status_reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'referrals_invitee_id_fkey'
            columns: ['invitee_id']
            isOneToOne: true
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'referrals_inviter_id_fkey'
            columns: ['inviter_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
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
          paid_star: boolean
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
          paid_star?: boolean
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
          paid_star?: boolean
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
      verifications: {
        Row: {
          created_at: string
          id: string
          pose: string
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          selfie_path: string | null
          status: string
          submitted_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          pose: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          selfie_path?: string | null
          status?: string
          submitted_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          pose?: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          selfie_path?: string | null
          status?: string
          submitted_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'verifications_user_id_fkey'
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
      admin_delete_experiment: { Args: { p_name: string }; Returns: undefined }
      admin_experiments: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_get_user: { Args: { p_user: string }; Returns: Json }
      admin_grant_credits: { Args: { p_amount: number; p_kind: string; p_user: string }; Returns: number }
      admin_grant_premium: { Args: { p_days: number; p_user: string }; Returns: string }
      admin_growth_funnel: { Args: { p_from: string; p_to: string }; Returns: Json }
      admin_growth_marketplace: { Args: { p_from: string; p_to: string }; Returns: Json }
      admin_growth_north_star: { Args: { p_from: string; p_to: string }; Returns: Json }
      admin_growth_paywall: { Args: { p_from: string; p_to: string }; Returns: Json }
      admin_growth_retention: { Args: { p_from: string; p_to: string }; Returns: Json }
      admin_growth_revenue: { Args: { p_from: string; p_to: string }; Returns: Json }
      admin_lifecycle_report: { Args: { p_days?: number }; Returns: Json }
      admin_metrics: { Args: { p_days?: number }; Returns: Json }
      admin_photo_queue: { Args: { p_limit?: number }; Returns: Json }
      admin_referral_summary: { Args: { p_user: string }; Returns: Json }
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
      admin_review_verification: { Args: { p_approve: boolean; p_id: string; p_reason?: string }; Returns: Json }
      admin_revoke_verification: { Args: { p_reason: string; p_user: string }; Returns: undefined }
      admin_risk_decide: {
        Args: { p_action: string; p_note?: string; p_reason?: string; p_user: string }
        Returns: Json
      }
      admin_risk_queue: { Args: { p_limit?: number; p_view?: string }; Returns: Json }
      admin_save_experiment: {
        Args: { p_active?: boolean; p_name: string; p_notes?: string; p_variants: string[] }
        Returns: Json
      }
      admin_search_users: {
        Args: {
          p_limit?: number
          p_offset?: number
          p_query?: string
          p_status?: Database['public']['Enums']['profile_status']
        }
        Returns: Json
      }
      admin_set_experiment_active: { Args: { p_active: boolean; p_name: string }; Returns: undefined }
      admin_set_user_status: {
        Args: { p_action: string; p_days?: number; p_reason: string; p_user: string }
        Returns: Json
      }
      admin_top_referrers: { Args: { p_days?: number; p_limit?: number }; Returns: Json }
      admin_update_config: {
        Args: { p_config: Json }
        Returns: {
          auto_approve_photos: boolean
          free_daily_likes: number
          free_weekly_stars: number
          id: number
          max_signups_per_minute: number
          plus_weekly_stars: number
          select_weekly_stars: number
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
      admin_verification_queue: { Args: { p_limit?: number }; Returns: Json }
      assert_clean_opener: { Args: { p_text: string }; Returns: undefined }
      assert_clean_profile_text: { Args: { p_text: string }; Returns: undefined }
      attach_referral: { Args: { p_code: string; p_invitee: string }; Returns: string }
      block_user: { Args: { p_target: string }; Returns: undefined }
      can_read_chat_object: { Args: { p_name: string }; Returns: boolean }
      can_read_review_object: { Args: { p_name: string }; Returns: boolean }
      can_view_profile: { Args: { p_target: string }; Returns: boolean }
      claim_email_notifications: { Args: { p_limit?: number }; Returns: Json }
      claim_lifecycle_sends: { Args: { p_limit?: number; p_now?: string; p_users?: string[] }; Returns: Json }
      claim_push_notifications: { Args: { p_limit?: number }; Returns: Json }
      claim_safety_emails: { Args: { p_limit?: number }; Returns: Json }
      claim_subscription_event: { Args: { p_event_at: string; p_subscription: string }; Returns: boolean }
      compat_breakdown: {
        Args: {
          a_drinking: Database['public']['Enums']['habit']
          a_goal: Database['public']['Enums']['relationship_goal']
          a_interests: string[]
          a_kids: Database['public']['Enums']['kids_plan']
          a_prompt_ids: string[]
          a_smoking: Database['public']['Enums']['habit']
          a_terms: string[]
          b_drinking: Database['public']['Enums']['habit']
          b_goal: Database['public']['Enums']['relationship_goal']
          b_interests: string[]
          b_kids: Database['public']['Enums']['kids_plan']
          b_prompt_ids: string[]
          b_smoking: Database['public']['Enums']['habit']
          b_terms: string[]
        }
        Returns: Json
      }
      complete_onboarding: { Args: Record<PropertyKey, never>; Returns: string }
      contains_contact_info: { Args: { p_text: string }; Returns: boolean }
      contains_link: { Args: { p_text: string }; Returns: boolean }
      create_date_share: {
        Args: { p_match_id: string; p_notes?: string; p_place: string; p_starts_at: string; p_time_zone?: string }
        Returns: Json
      }
      delete_photo: { Args: { p_photo_id: string }; Returns: Json }
      delete_push_subscription: { Args: { p_endpoint: string }; Returns: undefined }
      discover_profiles: { Args: { p_exclude?: string[]; p_limit?: number }; Returns: Json }
      experiment_variant: { Args: { p_experiment: string; p_user: string; p_variants: string[] }; Returns: string }
      finish_email_notification: { Args: { p_id: string; p_status: string }; Returns: undefined }
      finish_lifecycle_send: { Args: { p_error?: string; p_id: string; p_status: string }; Returns: undefined }
      finish_push_notification: { Args: { p_id: string; p_status: string }; Returns: undefined }
      finish_safety_email: { Args: { p_id: string; p_status: string }; Returns: undefined }
      forget_stripe_event: { Args: { p_event_id: string }; Returns: undefined }
      get_daily_picks: { Args: Record<PropertyKey, never>; Returns: Json }
      get_entitlements: { Args: Record<PropertyKey, never>; Returns: Json }
      get_experiment_variant: { Args: { p_experiment: string }; Returns: string }
      get_experiment_variant_for: { Args: { p_experiment: string; p_user: string }; Returns: string }
      get_like_count: { Args: Record<PropertyKey, never>; Returns: number }
      get_likes_received: { Args: { p_limit?: number }; Returns: Json }
      get_match: { Args: { p_match_id: string }; Returns: Json }
      get_matches: { Args: Record<PropertyKey, never>; Returns: Json }
      get_my_date_shares: { Args: { p_match_id?: string }; Returns: Json }
      get_my_invite: { Args: Record<PropertyKey, never>; Returns: Json }
      get_my_safety: { Args: Record<PropertyKey, never>; Returns: Json }
      get_notifications: { Args: { p_limit?: number }; Returns: Json }
      get_onboarding_state: { Args: Record<PropertyKey, never>; Returns: Json }
      get_profile: { Args: { p_user: string }; Returns: Json }
      get_unread_counts: { Args: Record<PropertyKey, never>; Returns: Json }
      get_verification: { Args: Record<PropertyKey, never>; Returns: Json }
      goal_index: { Args: { p_goal: Database['public']['Enums']['relationship_goal'] }; Returns: number }
      grant_credits: { Args: { p_amount: number; p_kind: string; p_ref: string; p_user: string }; Returns: Json }
      habit_fit: {
        Args: { p_a: Database['public']['Enums']['habit']; p_b: Database['public']['Enums']['habit'] }
        Returns: number
      }
      has_blocked_terms: { Args: { p_kinds: string[]; p_text: string }; Returns: boolean }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_blocked_pair: { Args: { p_a: string; p_b: string }; Returns: boolean }
      is_match_participant: { Args: { p_match_id: string }; Returns: boolean }
      is_premium: { Args: { p_user: string }; Returns: boolean }
      kids_stance: { Args: { p_kids: Database['public']['Enums']['kids_plan'] }; Returns: number }
      lookup_invite: {
        Args: { p_client?: string; p_code: string; p_viewer?: string; p_visitor?: string }
        Returns: Json
      }
      mark_notifications_read: { Args: { p_ids?: string[] }; Returns: number }
      mark_read: { Args: { p_match_id: string }; Returns: number }
      member_tier: { Args: { p_user: string }; Returns: string }
      message_risk_flags: { Args: { p_text: string }; Returns: string[] }
      message_visible: { Args: { p_message_id: string }; Returns: boolean }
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
      record_push_delivery: { Args: { p_endpoint: string; p_gone?: boolean; p_ok: boolean }; Returns: undefined }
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
      reverse_credits: { Args: { p_ref: string }; Returns: number }
      revoke_date_share: { Args: { p_id: string }; Returns: Json }
      rewind_last_swipe: { Args: Record<PropertyKey, never>; Returns: Json }
      risk_scan_text: { Args: { p_text: string }; Returns: string }
      same_page_answer_shares: { Args: { p_min_sample?: number }; Returns: Json }
      save_basics: { Args: { p_birthdate: string; p_display_name: string }; Returns: string }
      save_identity: {
        Args: {
          p_gender: Database['public']['Enums']['gender']
          p_gender_identity: string
          p_show_me: Database['public']['Enums']['gender'][]
        }
        Returns: undefined
      }
      save_onboarding_progress: { Args: { p_draft?: Json; p_furthest?: string; p_step: string }; Returns: undefined }
      save_push_subscription: {
        Args: { p_auth: string; p_endpoint: string; p_p256dh: string; p_user_agent?: string }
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
      set_intentions: {
        Args: {
          p_drinking?: Database['public']['Enums']['habit']
          p_kids?: Database['public']['Enums']['kids_plan']
          p_looking_for: Database['public']['Enums']['relationship_goal']
          p_smoking?: Database['public']['Enums']['habit']
        }
        Returns: undefined
      }
      set_interests: { Args: { p_height_cm?: number; p_interests: string[]; p_job_title?: string }; Returns: undefined }
      set_invite_photo: { Args: { p_show: boolean }; Returns: boolean }
      set_lifecycle_email_preference: {
        Args: { p_enabled: boolean; p_kind: string; p_user: string }
        Returns: undefined
      }
      set_lifecycle_preference: { Args: { p_enabled: boolean; p_kind: string }; Returns: undefined }
      set_location: { Args: { p_city_id: number }; Returns: string }
      set_paused: { Args: { p_paused: boolean }; Returns: string }
      set_prompts: { Args: { p_answers: Json }; Returns: undefined }
      set_stripe_customer: { Args: { p_customer: string; p_user: string }; Returns: undefined }
      start_verification: { Args: Record<PropertyKey, never>; Returns: Json }
      submit_verification: { Args: { p_id: string; p_path: string; p_user: string }; Returns: Json }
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
      track_client_events: { Args: { p_events: Json; p_user: string }; Returns: number }
      track_event: { Args: { p_name: string; p_props?: Json; p_user: string }; Returns: undefined }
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
      view_date_share: { Args: { p_token: string }; Returns: Json }
    }
    Enums: {
      app_role: 'user' | 'admin'
      gender: 'woman' | 'man' | 'nonbinary'
      habit: 'never' | 'sometimes' | 'often'
      kids_plan: 'want' | 'open' | 'not_sure' | 'dont_want' | 'have_want_more' | 'have_done'
      notification_type:
        | 'match'
        | 'message'
        | 'like'
        | 'superlike'
        | 'photo_approved'
        | 'photo_rejected'
        | 'account'
        | 'premium'
        | 'verification'
        | 'referral'
        | 'safety_notice'
        | 'moderation'
      photo_status: 'pending' | 'approved' | 'rejected'
      profile_status: 'onboarding' | 'active' | 'paused' | 'suspended' | 'banned'
      relationship_goal: 'long_term' | 'long_term_open' | 'figuring_out' | 'short_term_open' | 'short_term'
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
      habit: ['never', 'sometimes', 'often'],
      kids_plan: ['want', 'open', 'not_sure', 'dont_want', 'have_want_more', 'have_done'],
      notification_type: [
        'match',
        'message',
        'like',
        'superlike',
        'photo_approved',
        'photo_rejected',
        'account',
        'premium',
        'verification',
        'referral',
        'safety_notice',
        'moderation',
      ],
      photo_status: ['pending', 'approved', 'rejected'],
      profile_status: ['onboarding', 'active', 'paused', 'suspended', 'banned'],
      relationship_goal: ['long_term', 'long_term_open', 'figuring_out', 'short_term_open', 'short_term'],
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
    },
  },
} as const
