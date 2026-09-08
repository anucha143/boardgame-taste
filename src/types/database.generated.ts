export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      account_consents: {
        Row: {
          age_over_18_confirmed_at: string | null
          created_at: string
          privacy_acknowledged_at: string
          privacy_version: string
          terms_accepted_at: string
          terms_version: string
          user_id: string
        }
        Insert: {
          age_over_18_confirmed_at?: string | null
          created_at?: string
          privacy_acknowledged_at: string
          privacy_version: string
          terms_accepted_at: string
          terms_version: string
          user_id: string
        }
        Update: {
          age_over_18_confirmed_at?: string | null
          created_at?: string
          privacy_acknowledged_at?: string
          privacy_version?: string
          terms_accepted_at?: string
          terms_version?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_consents_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      account_deletion_requests: {
        Row: {
          completed_at: string | null
          deletion_mode: string
          id: string
          locked_at: string | null
          locked_by: string | null
          purge_after: string
          requested_at: string
          status: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          deletion_mode?: string
          id?: string
          locked_at?: string | null
          locked_by?: string | null
          purge_after?: string
          requested_at?: string
          status?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          deletion_mode?: string
          id?: string
          locked_at?: string | null
          locked_by?: string | null
          purge_after?: string
          requested_at?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_deletion_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      account_state_versions: {
        Row: {
          revision: number
          updated_at: string
          user_id: string
        }
        Insert: {
          revision?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          revision?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_state_versions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      account_storage_cleanup_jobs: {
        Row: {
          auth_deleted_at: string | null
          cleanup_after: string
          created_at: string
          user_id: string
        }
        Insert: {
          auth_deleted_at?: string | null
          cleanup_after?: string
          created_at?: string
          user_id: string
        }
        Update: {
          auth_deleted_at?: string | null
          cleanup_after?: string
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      api_rate_limits: {
        Row: {
          bucket: string
          expires_at: string
          key_hash: string
          request_count: number
          window_start: string
        }
        Insert: {
          bucket: string
          expires_at: string
          key_hash: string
          request_count?: number
          window_start: string
        }
        Update: {
          bucket?: string
          expires_at?: string
          key_hash?: string
          request_count?: number
          window_start?: string
        }
        Relationships: []
      }
      audit_events: {
        Row: {
          actor_user_id: string | null
          created_at: string
          event_type: string
          id: number
          metadata: Json
          request_id: string | null
          subject_user_id: string | null
        }
        Insert: {
          actor_user_id?: string | null
          created_at?: string
          event_type: string
          id?: number
          metadata?: Json
          request_id?: string | null
          subject_user_id?: string | null
        }
        Update: {
          actor_user_id?: string | null
          created_at?: string
          event_type?: string
          id?: number
          metadata?: Json
          request_id?: string | null
          subject_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_events_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "audit_events_subject_user_id_fkey"
            columns: ["subject_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      bgg_catalog_items: {
        Row: {
          average_rating: number | null
          bgg_id: number
          created_at: string
          game_rank: number | null
          normalized_name: string
          primary_name: string
          snapshot_id: string
          source_fetched_at: string
        }
        Insert: {
          average_rating?: number | null
          bgg_id: number
          created_at?: string
          game_rank?: number | null
          normalized_name: string
          primary_name: string
          snapshot_id: string
          source_fetched_at: string
        }
        Update: {
          average_rating?: number | null
          bgg_id?: number
          created_at?: string
          game_rank?: number | null
          normalized_name?: string
          primary_name?: string
          snapshot_id?: string
          source_fetched_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bgg_catalog_items_snapshot_id_fkey"
            columns: ["snapshot_id"]
            isOneToOne: false
            referencedRelation: "bgg_catalog_snapshots"
            referencedColumns: ["id"]
          },
        ]
      }
      bgg_catalog_snapshots: {
        Row: {
          activated_at: string | null
          added_row_count: number
          created_at: string
          csv_bytes: number
          distinct_id_count: number
          duplicate_row_count: number
          failure_code: string | null
          id: string
          import_duration_ms: number
          imported_at: string | null
          importer_version: string
          invalid_row_count: number
          previous_snapshot_id: string | null
          ranked_row_count: number
          rated_row_count: number
          retired_row_count: number
          row_count: number
          source_bytes: number
          source_fetched_at: string
          source_sha256: string
          source_url: string
          status: string
          unranked_row_count: number
          updated_at: string
          updated_row_count: number
          valid_row_count: number
        }
        Insert: {
          activated_at?: string | null
          added_row_count?: number
          created_at?: string
          csv_bytes: number
          distinct_id_count: number
          duplicate_row_count: number
          failure_code?: string | null
          id?: string
          import_duration_ms?: number
          imported_at?: string | null
          importer_version: string
          invalid_row_count: number
          previous_snapshot_id?: string | null
          ranked_row_count: number
          rated_row_count: number
          retired_row_count?: number
          row_count: number
          source_bytes: number
          source_fetched_at: string
          source_sha256: string
          source_url?: string
          status?: string
          unranked_row_count: number
          updated_at?: string
          updated_row_count?: number
          valid_row_count: number
        }
        Update: {
          activated_at?: string | null
          added_row_count?: number
          created_at?: string
          csv_bytes?: number
          distinct_id_count?: number
          duplicate_row_count?: number
          failure_code?: string | null
          id?: string
          import_duration_ms?: number
          imported_at?: string | null
          importer_version?: string
          invalid_row_count?: number
          previous_snapshot_id?: string | null
          ranked_row_count?: number
          rated_row_count?: number
          retired_row_count?: number
          row_count?: number
          source_bytes?: number
          source_fetched_at?: string
          source_sha256?: string
          source_url?: string
          status?: string
          unranked_row_count?: number
          updated_at?: string
          updated_row_count?: number
          valid_row_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "bgg_catalog_snapshots_previous_snapshot_id_fkey"
            columns: ["previous_snapshot_id"]
            isOneToOne: false
            referencedRelation: "bgg_catalog_snapshots"
            referencedColumns: ["id"]
          },
        ]
      }
      bgg_hot_cache: {
        Row: {
          fresh_until: string
          game_type: string
          response_payload: Json
          source_fetched_at: string
          stale_until: string
          updated_at: string
        }
        Insert: {
          fresh_until: string
          game_type: string
          response_payload: Json
          source_fetched_at: string
          stale_until: string
          updated_at?: string
        }
        Update: {
          fresh_until?: string
          game_type?: string
          response_payload?: Json
          source_fetched_at?: string
          stale_until?: string
          updated_at?: string
        }
        Relationships: []
      }
      bgg_search_cache: {
        Row: {
          created_at: string
          fresh_until: string
          normalized_query: string
          query_key: string
          response_payload: Json
          source_fetched_at: string
          stale_until: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          fresh_until: string
          normalized_query: string
          query_key: string
          response_payload: Json
          source_fetched_at: string
          stale_until: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          fresh_until?: string
          normalized_query?: string
          query_key?: string
          response_payload?: Json
          source_fetched_at?: string
          stale_until?: string
          updated_at?: string
        }
        Relationships: []
      }
      bgg_sync_jobs: {
        Row: {
          attempts: number
          created_at: string
          external_key: string
          game_id: string | null
          id: string
          job_type: string
          last_error_code: string | null
          last_requested_at: string
          locked_at: string | null
          locked_by: string | null
          max_attempts: number
          next_run_at: string
          priority: number
          request_source: string | null
          status: string
          updated_at: string
        }
        Insert: {
          attempts?: number
          created_at?: string
          external_key: string
          game_id?: string | null
          id?: string
          job_type: string
          last_error_code?: string | null
          last_requested_at?: string
          locked_at?: string | null
          locked_by?: string | null
          max_attempts?: number
          next_run_at?: string
          priority?: number
          request_source?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          external_key?: string
          game_id?: string | null
          id?: string
          job_type?: string
          last_error_code?: string | null
          last_requested_at?: string
          locked_at?: string | null
          locked_by?: string | null
          max_attempts?: number
          next_run_at?: string
          priority?: number
          request_source?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bgg_sync_jobs_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
        ]
      }
      data_export_requests: {
        Row: {
          completed_at: string | null
          expires_at: string | null
          id: string
          requested_at: string
          status: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          expires_at?: string | null
          id?: string
          requested_at?: string
          status?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          expires_at?: string | null
          id?: string
          requested_at?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "data_export_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      game_names: {
        Row: {
          game_id: string
          id: number
          language_code: string | null
          name: string
          name_type: string
        }
        Insert: {
          game_id: string
          id?: number
          language_code?: string | null
          name: string
          name_type?: string
        }
        Update: {
          game_id?: string
          id?: number
          language_code?: string | null
          name?: string
          name_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_names_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
        ]
      }
      game_taxonomies: {
        Row: {
          game_id: string
          taxonomy_id: string
        }
        Insert: {
          game_id: string
          taxonomy_id: string
        }
        Update: {
          game_id?: string
          taxonomy_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_taxonomies_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_taxonomies_taxonomy_id_fkey"
            columns: ["taxonomy_id"]
            isOneToOne: false
            referencedRelation: "taxonomies"
            referencedColumns: ["id"]
          },
        ]
      }
      games: {
        Row: {
          bayes_rating: number | null
          bgg_id: number
          bgg_rating: number | null
          complexity_weight: number | null
          created_at: string
          description: string | null
          fresh_until: string
          game_type: string
          id: string
          image_url: string | null
          max_players: number | null
          max_playtime_minutes: number | null
          min_age: number | null
          min_players: number | null
          min_playtime_minutes: number | null
          primary_name: string
          source_fetched_at: string
          stale_until: string
          thumbnail_url: string | null
          updated_at: string
          year_published: number | null
        }
        Insert: {
          bayes_rating?: number | null
          bgg_id: number
          bgg_rating?: number | null
          complexity_weight?: number | null
          created_at?: string
          description?: string | null
          fresh_until: string
          game_type?: string
          id?: string
          image_url?: string | null
          max_players?: number | null
          max_playtime_minutes?: number | null
          min_age?: number | null
          min_players?: number | null
          min_playtime_minutes?: number | null
          primary_name: string
          source_fetched_at: string
          stale_until: string
          thumbnail_url?: string | null
          updated_at?: string
          year_published?: number | null
        }
        Update: {
          bayes_rating?: number | null
          bgg_id?: number
          bgg_rating?: number | null
          complexity_weight?: number | null
          created_at?: string
          description?: string | null
          fresh_until?: string
          game_type?: string
          id?: string
          image_url?: string | null
          max_players?: number | null
          max_playtime_minutes?: number | null
          min_age?: number | null
          min_players?: number | null
          min_playtime_minutes?: number | null
          primary_name?: string
          source_fetched_at?: string
          stale_until?: string
          thumbnail_url?: string | null
          updated_at?: string
          year_published?: number | null
        }
        Relationships: []
      }
      play_participants: {
        Row: {
          created_at: string
          guest_name: string | null
          id: string
          is_winner: boolean | null
          play_session_id: string
          profile_id: string | null
          result: string | null
          seat_order: number | null
        }
        Insert: {
          created_at?: string
          guest_name?: string | null
          id?: string
          is_winner?: boolean | null
          play_session_id: string
          profile_id?: string | null
          result?: string | null
          seat_order?: number | null
        }
        Update: {
          created_at?: string
          guest_name?: string | null
          id?: string
          is_winner?: boolean | null
          play_session_id?: string
          profile_id?: string | null
          result?: string | null
          seat_order?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "play_participants_play_session_id_fkey"
            columns: ["play_session_id"]
            isOneToOne: false
            referencedRelation: "play_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "play_participants_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      play_sessions: {
        Row: {
          broad_location: string | null
          created_at: string
          duration_minutes: number | null
          game_id: string
          id: string
          idempotency_key: string
          played_on: string
          player_count: number | null
          private_note: string | null
          result_summary: string | null
          started_at: string | null
          updated_at: string
          user_id: string
          visibility: string
        }
        Insert: {
          broad_location?: string | null
          created_at?: string
          duration_minutes?: number | null
          game_id: string
          id?: string
          idempotency_key?: string
          played_on: string
          player_count?: number | null
          private_note?: string | null
          result_summary?: string | null
          started_at?: string | null
          updated_at?: string
          user_id: string
          visibility?: string
        }
        Update: {
          broad_location?: string | null
          created_at?: string
          duration_minutes?: number | null
          game_id?: string
          id?: string
          idempotency_key?: string
          played_on?: string
          player_count?: number | null
          private_note?: string | null
          result_summary?: string | null
          started_at?: string | null
          updated_at?: string
          user_id?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "play_sessions_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "play_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      product_events: {
        Row: {
          anonymous_id: string | null
          event_name: string
          id: number
          occurred_at: string
          properties: Json
          user_id: string | null
        }
        Insert: {
          anonymous_id?: string | null
          event_name: string
          id?: number
          occurred_at?: string
          properties?: Json
          user_id?: string | null
        }
        Update: {
          anonymous_id?: string | null
          event_name?: string
          id?: number
          occurred_at?: string
          properties?: Json
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      profile_blocks: {
        Row: {
          blocked_user_id: string
          blocker_user_id: string
          created_at: string
        }
        Insert: {
          blocked_user_id: string
          blocker_user_id: string
          created_at?: string
        }
        Update: {
          blocked_user_id?: string
          blocker_user_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_blocks_blocked_user_id_fkey"
            columns: ["blocked_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "profile_blocks_blocker_user_id_fkey"
            columns: ["blocker_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      profile_privacy_settings: {
        Row: {
          area_visibility: string
          contact_visibility: string
          interests_visibility: string
          library_visibility: string
          play_styles_visibility: string
          recent_plays_visibility: string
          updated_at: string
          user_id: string
        }
        Insert: {
          area_visibility?: string
          contact_visibility?: string
          interests_visibility?: string
          library_visibility?: string
          play_styles_visibility?: string
          recent_plays_visibility?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          area_visibility?: string
          contact_visibility?: string
          interests_visibility?: string
          library_visibility?: string
          play_styles_visibility?: string
          recent_plays_visibility?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_privacy_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      profile_reports: {
        Row: {
          content_snapshot: Json
          created_at: string
          details: string | null
          id: string
          public_reference: string
          reason: string
          reported_user_id: string | null
          reporter_user_id: string | null
          resolution: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: string
        }
        Insert: {
          content_snapshot?: Json
          created_at?: string
          details?: string | null
          id?: string
          public_reference: string
          reason: string
          reported_user_id?: string | null
          reporter_user_id?: string | null
          resolution?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
        }
        Update: {
          content_snapshot?: Json
          created_at?: string
          details?: string | null
          id?: string
          public_reference?: string
          reason?: string
          reported_user_id?: string | null
          reporter_user_id?: string | null
          resolution?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_reports_reported_user_id_fkey"
            columns: ["reported_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "profile_reports_reporter_user_id_fkey"
            columns: ["reporter_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "profile_reports_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      profile_social_artifact_jobs: {
        Row: {
          attempts: number
          generation: number
          last_error_code: string | null
          locked_at: string | null
          locked_by: string | null
          next_run_at: string
          reason: string
          requested_at: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          attempts?: number
          generation?: number
          last_error_code?: string | null
          locked_at?: string | null
          locked_by?: string | null
          next_run_at?: string
          reason: string
          requested_at?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          attempts?: number
          generation?: number
          last_error_code?: string | null
          locked_at?: string | null
          locked_by?: string | null
          next_run_at?: string
          reason?: string
          requested_at?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_social_artifact_jobs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      profile_social_artifacts: {
        Row: {
          generated_at: string
          invalidated_at: string | null
          object_path: string
          projection_hash: string
          updated_at: string
          user_id: string
          username: string
        }
        Insert: {
          generated_at?: string
          invalidated_at?: string | null
          object_path: string
          projection_hash: string
          updated_at?: string
          user_id: string
          username: string
        }
        Update: {
          generated_at?: string
          invalidated_at?: string | null
          object_path?: string
          projection_hash?: string
          updated_at?: string
          user_id?: string
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_social_artifacts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_status: string
          avatar_path: string | null
          bio: string
          broad_area: string | null
          contact_links: Json
          created_at: string
          display_name: string
          experience_level: string
          locale: string
          onboarding_completed_at: string | null
          onboarding_step: number
          open_to_invites: boolean
          play_style: string
          play_styles: string[]
          profile_visibility: string
          time_zone: string
          updated_at: string
          user_id: string
          username: string
        }
        Insert: {
          account_status?: string
          avatar_path?: string | null
          bio?: string
          broad_area?: string | null
          contact_links?: Json
          created_at?: string
          display_name: string
          experience_level?: string
          locale?: string
          onboarding_completed_at?: string | null
          onboarding_step?: number
          open_to_invites?: boolean
          play_style?: string
          play_styles?: string[]
          profile_visibility?: string
          time_zone?: string
          updated_at?: string
          user_id: string
          username: string
        }
        Update: {
          account_status?: string
          avatar_path?: string | null
          bio?: string
          broad_area?: string | null
          contact_links?: Json
          created_at?: string
          display_name?: string
          experience_level?: string
          locale?: string
          onboarding_completed_at?: string | null
          onboarding_step?: number
          open_to_invites?: boolean
          play_style?: string
          play_styles?: string[]
          profile_visibility?: string
          time_zone?: string
          updated_at?: string
          user_id?: string
          username?: string
        }
        Relationships: []
      }
      recommendation_feedback: {
        Row: {
          created_at: string
          feedback: string
          id: string
          reason_code: string | null
          recommendation_item_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          feedback: string
          id?: string
          reason_code?: string | null
          recommendation_item_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          feedback?: string
          id?: string
          reason_code?: string | null
          recommendation_item_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recommendation_feedback_recommendation_item_id_fkey"
            columns: ["recommendation_item_id"]
            isOneToOne: false
            referencedRelation: "recommendation_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recommendation_feedback_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      recommendation_items: {
        Row: {
          created_at: string
          game_id: string
          id: string
          rank: number
          reason_codes: string[]
          run_id: string
          score: number
          score_components: Json
        }
        Insert: {
          created_at?: string
          game_id: string
          id?: string
          rank: number
          reason_codes?: string[]
          run_id: string
          score: number
          score_components: Json
        }
        Update: {
          created_at?: string
          game_id?: string
          id?: string
          rank?: number
          reason_codes?: string[]
          run_id?: string
          score?: number
          score_components?: Json
        }
        Relationships: [
          {
            foreignKeyName: "recommendation_items_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recommendation_items_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "recommendation_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      recommendation_runs: {
        Row: {
          algorithm_version: string
          context: Json
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          algorithm_version: string
          context?: Json
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          algorithm_version?: string
          context?: Json
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recommendation_runs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      reserved_usernames: {
        Row: {
          created_at: string
          reason: string
          username: string
        }
        Insert: {
          created_at?: string
          reason?: string
          username: string
        }
        Update: {
          created_at?: string
          reason?: string
          username?: string
        }
        Relationships: []
      }
      taxonomies: {
        Row: {
          bgg_id: number
          id: string
          name: string
          taxonomy_type: string
        }
        Insert: {
          bgg_id: number
          id?: string
          name: string
          taxonomy_type: string
        }
        Update: {
          bgg_id?: number
          id?: string
          name?: string
          taxonomy_type?: string
        }
        Relationships: []
      }
      user_game_statuses: {
        Row: {
          created_at: string
          game_id: string
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          game_id: string
          status: string
          user_id: string
        }
        Update: {
          created_at?: string
          game_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_game_statuses_user_id_game_id_fkey"
            columns: ["user_id", "game_id"]
            isOneToOne: false
            referencedRelation: "user_games"
            referencedColumns: ["user_id", "game_id"]
          },
        ]
      }
      user_games: {
        Row: {
          created_at: string
          game_id: string
          personal_rating: number | null
          pin_position: number | null
          pinned: boolean
          private_note: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          game_id: string
          personal_rating?: number | null
          pin_position?: number | null
          pinned?: boolean
          private_note?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          game_id?: string
          personal_rating?: number | null
          pin_position?: number | null
          pinned?: boolean
          private_note?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_games_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_games_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      user_hidden_recommendations: {
        Row: {
          created_at: string
          game_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          game_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          game_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_hidden_recommendations_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_hidden_recommendations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      user_preferences: {
        Row: {
          max_complexity: number
          max_duration_minutes: number
          max_players: number
          min_complexity: number
          min_duration_minutes: number
          min_players: number
          updated_at: string
          user_id: string
        }
        Insert: {
          max_complexity?: number
          max_duration_minutes?: number
          max_players?: number
          min_complexity?: number
          min_duration_minutes?: number
          min_players?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          max_complexity?: number
          max_duration_minutes?: number
          max_players?: number
          min_complexity?: number
          min_duration_minutes?: number
          min_players?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      user_roles: {
        Row: {
          granted_at: string
          granted_by: string | null
          role: string
          user_id: string
        }
        Insert: {
          granted_at?: string
          granted_by?: string | null
          role: string
          user_id: string
        }
        Update: {
          granted_at?: string
          granted_by?: string | null
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_granted_by_fkey"
            columns: ["granted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "user_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      user_taxonomy_preferences: {
        Row: {
          created_at: string
          preference: string
          rank_position: number | null
          taxonomy_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          preference?: string
          rank_position?: number | null
          taxonomy_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          preference?: string
          rank_position?: number | null
          taxonomy_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_taxonomy_preferences_taxonomy_id_fkey"
            columns: ["taxonomy_id"]
            isOneToOne: false
            referencedRelation: "taxonomies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_taxonomy_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
    }
    Views: {
      user_game_stats: {
        Row: {
          game_id: string | null
          last_played_on: string | null
          play_count: number | null
          total_duration_minutes: number | null
          user_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "play_sessions_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "play_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
    }
    Functions: {
      activate_bgg_catalog_snapshot: {
        Args: { p_max_shrink_percent?: number; p_snapshot_id: string }
        Returns: undefined
      }
      activate_oauth_signup: {
        Args: {
          p_privacy_version: string
          p_terms_version: string
          p_user_id: string
        }
        Returns: boolean
      }
      cancel_account_deletion: { Args: never; Returns: Json }
      claim_account_state_revision: {
        Args: { p_expected_revision: number; p_user_id: string }
        Returns: number
      }
      claim_bgg_detail_hydration_jobs: {
        Args: { p_limit?: number; p_worker_id: string }
        Returns: {
          attempts: number
          created_at: string
          external_key: string
          game_id: string | null
          id: string
          job_type: string
          last_error_code: string | null
          last_requested_at: string
          locked_at: string | null
          locked_by: string | null
          max_attempts: number
          next_run_at: string
          priority: number
          request_source: string | null
          status: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "bgg_sync_jobs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_bgg_legacy_sync_jobs: {
        Args: { p_limit?: number; p_worker_id: string }
        Returns: {
          attempts: number
          created_at: string
          external_key: string
          game_id: string | null
          id: string
          job_type: string
          last_error_code: string | null
          last_requested_at: string
          locked_at: string | null
          locked_by: string | null
          max_attempts: number
          next_run_at: string
          priority: number
          request_source: string | null
          status: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "bgg_sync_jobs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_bgg_sync_jobs: {
        Args: { p_limit?: number; p_worker_id: string }
        Returns: {
          attempts: number
          created_at: string
          external_key: string
          game_id: string | null
          id: string
          job_type: string
          last_error_code: string | null
          last_requested_at: string
          locked_at: string | null
          locked_by: string | null
          max_attempts: number
          next_run_at: string
          priority: number
          request_source: string | null
          status: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "bgg_sync_jobs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_due_account_deletions: {
        Args: { p_limit?: number; p_worker_id: string }
        Returns: {
          id: string
          purge_after: string
          user_id: string
        }[]
      }
      claim_profile_social_artifact_job: {
        Args: { p_user_id: string; p_worker_id: string }
        Returns: {
          attempts: number
          generation: number
          last_error_code: string | null
          locked_at: string | null
          locked_by: string | null
          next_run_at: string
          reason: string
          requested_at: string
          status: string
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "profile_social_artifact_jobs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_profile_social_artifact_jobs: {
        Args: { p_limit?: number; p_worker_id: string }
        Returns: {
          attempts: number
          generation: number
          last_error_code: string | null
          locked_at: string | null
          locked_by: string | null
          next_run_at: string
          reason: string
          requested_at: string
          status: string
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "profile_social_artifact_jobs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      consume_api_rate_limit: {
        Args: {
          p_bucket: string
          p_expires_at: string
          p_key_hash: string
          p_limit: number
          p_window_start: string
        }
        Returns: boolean
      }
      discover_bgg_catalog: {
        Args: {
          p_after_bgg_id?: number
          p_after_complexity?: number
          p_after_name?: string
          p_after_rank?: number
          p_after_rating?: number
          p_after_score?: number
          p_after_year?: number
          p_category?: string
          p_complexity_max?: number
          p_complexity_min?: number
          p_game_type?: string
          p_include_metadata?: boolean
          p_limit?: number
          p_max_minutes?: number
          p_mechanic?: string
          p_players?: number
          p_query?: string
          p_snapshot_id: string
          p_sort?: string
        }
        Returns: {
          average_rating: number
          bgg_id: number
          bgg_rating: number
          categories: Json
          complexity_key: number
          complexity_weight: number
          detail_available: boolean
          detail_count: number
          detail_newest_at: string
          detail_source_fetched_at: string
          game_rank: number
          game_type: string
          image_url: string
          max_players: number
          max_playtime_minutes: number
          mechanics: Json
          min_players: number
          min_playtime_minutes: number
          name_key: string
          primary_name: string
          rank_key: number
          rating_key: number
          result_count: number
          sort_score: number
          thumbnail_url: string
          year_key: number
          year_published: number
        }[]
      }
      enqueue_bgg_catalog_backfill: {
        Args: { p_limit?: number }
        Returns: number
      }
      enqueue_bgg_detail_hydration: {
        Args: { p_bgg_ids: number[]; p_priority: number; p_source: string }
        Returns: number
      }
      ensure_profile_social_artifact_job: {
        Args: { p_reason: string; p_user_id: string }
        Returns: number
      }
      get_bgg_catalog_rollout_metrics: {
        Args: never
        Returns: {
          active_snapshot_id: string
          queue_depth: number
          queue_failed: number
          queue_max_attempts: number
          queue_oldest_age_seconds: number
          queue_pending: number
          queue_retryable: number
          queue_running: number
          snapshot_age_seconds: number
          snapshot_rows: number
          snapshot_source_fetched_at: string
          snapshot_status: string
        }[]
      }
      get_own_account_status: { Args: never; Returns: Json }
      get_profile_social_projection: {
        Args: { p_user_id: string }
        Returns: Json
      }
      get_public_profile: { Args: { p_username: string }; Returns: Json }
      get_public_profile_v2: { Args: { p_username: string }; Returns: Json }
      get_public_profile_v3: { Args: { p_username: string }; Returns: Json }
      get_public_profile_v4: { Args: { p_username: string }; Returns: Json }
      get_public_profile_v5: { Args: { p_username: string }; Returns: Json }
      get_public_profile_v6: { Args: { p_username: string }; Returns: Json }
      has_sufficient_aal: { Args: never; Returns: boolean }
      is_active_user: { Args: never; Returns: boolean }
      is_moderator: { Args: never; Returns: boolean }
      is_safe_contact_links: {
        Args: { p_contact_links: Json }
        Returns: boolean
      }
      moderate_profile_report: {
        Args: {
          p_action: string
          p_content_field?: string
          p_reason: string
          p_report_id: string
        }
        Returns: Json
      }
      prepare_library_game: { Args: { p_bgg_id: number }; Returns: boolean }
      publish_profile_social_artifact: {
        Args: {
          p_generation: number
          p_object_path: string
          p_projection_hash: string
          p_user_id: string
          p_username: string
          p_worker_id: string
        }
        Returns: boolean
      }
      queue_profile_social_artifact: {
        Args: { p_reason: string; p_user_id: string }
        Returns: number
      }
      request_account_deletion: { Args: never; Returns: Json }
      request_permanent_account_deletion: {
        Args: { p_confirmation: string }
        Returns: Json
      }
      resolve_profile_report: {
        Args: { p_report_id: string; p_resolution?: string; p_status: string }
        Returns: Json
      }
      restore_bgg_catalog_snapshot: {
        Args: { p_snapshot_id: string }
        Returns: undefined
      }
      retry_permanent_account_deletion: {
        Args: { p_request_id: string }
        Returns: Json
      }
      save_account_state: {
        Args: {
          p_complete_onboarding?: boolean
          p_expected_revision: number
          p_locale?: string
          p_state: Json
        }
        Returns: number
      }
      save_account_state_v2: {
        Args: {
          p_complete_onboarding?: boolean
          p_expected_revision: number
          p_locale?: string
          p_state: Json
        }
        Returns: number
      }
      save_account_state_v3: {
        Args: {
          p_complete_onboarding?: boolean
          p_expected_revision: number
          p_locale?: string
          p_state: Json
        }
        Returns: number
      }
      save_account_state_v4: {
        Args: {
          p_complete_onboarding?: boolean
          p_expected_revision: number
          p_locale?: string
          p_state: Json
        }
        Returns: number
      }
      save_account_state_v5: {
        Args: {
          p_complete_onboarding?: boolean
          p_expected_revision: number
          p_locale?: string
          p_state: Json
        }
        Returns: number
      }
      save_account_state_v6: {
        Args: {
          p_complete_onboarding?: boolean
          p_expected_revision: number
          p_locale?: string
          p_state: Json
        }
        Returns: number
      }
      save_account_state_v7: {
        Args: {
          p_complete_onboarding?: boolean
          p_expected_revision: number
          p_locale?: string
          p_state: Json
        }
        Returns: number
      }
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
