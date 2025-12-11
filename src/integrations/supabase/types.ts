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
      athletes: {
        Row: {
          belt: string | null
          created_at: string
          id: string
          is_active: boolean
          name: string
          team: string | null
          weight_class: string | null
        }
        Insert: {
          belt?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          team?: string | null
          weight_class?: string | null
        }
        Update: {
          belt?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          team?: string | null
          weight_class?: string | null
        }
        Relationships: []
      }
      draft_nominations: {
        Row: {
          athlete_id: string
          created_at: string
          current_bid: number
          expires_at: string | null
          id: string
          leading_member_id: string | null
          league_id: string
          nominated_by_member_id: string
          one_hour_warning_sent: boolean
          status: Database["public"]["Enums"]["nomination_status"]
          updated_at: string
        }
        Insert: {
          athlete_id: string
          created_at?: string
          current_bid?: number
          expires_at?: string | null
          id?: string
          leading_member_id?: string | null
          league_id: string
          nominated_by_member_id: string
          one_hour_warning_sent?: boolean
          status?: Database["public"]["Enums"]["nomination_status"]
          updated_at?: string
        }
        Update: {
          athlete_id?: string
          created_at?: string
          current_bid?: number
          expires_at?: string | null
          id?: string
          leading_member_id?: string | null
          league_id?: string
          nominated_by_member_id?: string
          one_hour_warning_sent?: boolean
          status?: Database["public"]["Enums"]["nomination_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "draft_nominations_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "draft_nominations_leading_member_id_fkey"
            columns: ["leading_member_id"]
            isOneToOne: false
            referencedRelation: "league_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "draft_nominations_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "draft_nominations_nominated_by_member_id_fkey"
            columns: ["nominated_by_member_id"]
            isOneToOne: false
            referencedRelation: "league_members"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          created_at: string
          event_date: string | null
          id: string
          multiplier: number
          name: string
          tier: Database["public"]["Enums"]["event_tier"]
        }
        Insert: {
          created_at?: string
          event_date?: string | null
          id?: string
          multiplier?: number
          name: string
          tier?: Database["public"]["Enums"]["event_tier"]
        }
        Update: {
          created_at?: string
          event_date?: string | null
          id?: string
          multiplier?: number
          name?: string
          tier?: Database["public"]["Enums"]["event_tier"]
        }
        Relationships: []
      }
      free_agency_bids: {
        Row: {
          athlete_id: string
          bid_amount: number
          created_at: string
          expires_at: string
          id: string
          league_id: string
          member_id: string
          status: string
        }
        Insert: {
          athlete_id: string
          bid_amount: number
          created_at?: string
          expires_at?: string
          id?: string
          league_id: string
          member_id: string
          status?: string
        }
        Update: {
          athlete_id?: string
          bid_amount?: number
          created_at?: string
          expires_at?: string
          id?: string
          league_id?: string
          member_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "free_agency_bids_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "free_agency_bids_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "free_agency_bids_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "league_members"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by_user_id: string
          league_id: string
          status: Database["public"]["Enums"]["invitation_status"]
          token: string
        }
        Insert: {
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by_user_id: string
          league_id: string
          status?: Database["public"]["Enums"]["invitation_status"]
          token?: string
        }
        Update: {
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by_user_id?: string
          league_id?: string
          status?: Database["public"]["Enums"]["invitation_status"]
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitations_invited_by_user_id_fkey"
            columns: ["invited_by_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
        ]
      }
      league_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          league_id: string
          member_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          league_id: string
          member_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          league_id?: string
          member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "league_comments_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_comments_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "league_members"
            referencedColumns: ["id"]
          },
        ]
      }
      league_members: {
        Row: {
          budget_remaining: number
          created_at: string
          id: string
          injury_replacements_used: number
          league_id: string
          role: Database["public"]["Enums"]["member_role"]
          team_name: string
          user_id: string
        }
        Insert: {
          budget_remaining?: number
          created_at?: string
          id?: string
          injury_replacements_used?: number
          league_id: string
          role?: Database["public"]["Enums"]["member_role"]
          team_name: string
          user_id: string
        }
        Update: {
          budget_remaining?: number
          created_at?: string
          id?: string
          injury_replacements_used?: number
          league_id?: string
          role?: Database["public"]["Enums"]["member_role"]
          team_name?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "league_members_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      leagues: {
        Row: {
          commissioner_id: string
          created_at: string
          event_arc_description: string | null
          id: string
          last_turn_reminder_sent: string | null
          name: string
          season_type: Database["public"]["Enums"]["season_type"]
          status: Database["public"]["Enums"]["league_status"]
          updated_at: string
        }
        Insert: {
          commissioner_id: string
          created_at?: string
          event_arc_description?: string | null
          id?: string
          last_turn_reminder_sent?: string | null
          name: string
          season_type?: Database["public"]["Enums"]["season_type"]
          status?: Database["public"]["Enums"]["league_status"]
          updated_at?: string
        }
        Update: {
          commissioner_id?: string
          created_at?: string
          event_arc_description?: string | null
          id?: string
          last_turn_reminder_sent?: string | null
          name?: string
          season_type?: Database["public"]["Enums"]["season_type"]
          status?: Database["public"]["Enums"]["league_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "leagues_commissioner_id_fkey"
            columns: ["commissioner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      matches: {
        Row: {
          athlete_id: string
          created_at: string
          event_id: string
          id: string
          is_podium_bronze: boolean
          is_podium_gold: boolean
          is_podium_silver: boolean
          method: Database["public"]["Enums"]["win_method"]
          opponent_tier: Database["public"]["Enums"]["opponent_tier"] | null
          raw_points: number
          result: Database["public"]["Enums"]["match_result"]
        }
        Insert: {
          athlete_id: string
          created_at?: string
          event_id: string
          id?: string
          is_podium_bronze?: boolean
          is_podium_gold?: boolean
          is_podium_silver?: boolean
          method?: Database["public"]["Enums"]["win_method"]
          opponent_tier?: Database["public"]["Enums"]["opponent_tier"] | null
          raw_points?: number
          result: Database["public"]["Enums"]["match_result"]
        }
        Update: {
          athlete_id?: string
          created_at?: string
          event_id?: string
          id?: string
          is_podium_bronze?: boolean
          is_podium_gold?: boolean
          is_podium_silver?: boolean
          method?: Database["public"]["Enums"]["win_method"]
          opponent_tier?: Database["public"]["Enums"]["opponent_tier"] | null
          raw_points?: number
          result?: Database["public"]["Enums"]["match_result"]
        }
        Relationships: [
          {
            foreignKeyName: "matches_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string
          id: string
          name: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email: string
          id: string
          name?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          id?: string
          name?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      roster_slots: {
        Row: {
          acquired_via: Database["public"]["Enums"]["acquired_via"]
          active: boolean
          athlete_id: string
          created_at: string
          id: string
          league_member_id: string
          purchase_price: number
          slot_type: Database["public"]["Enums"]["slot_type"]
        }
        Insert: {
          acquired_via?: Database["public"]["Enums"]["acquired_via"]
          active?: boolean
          athlete_id: string
          created_at?: string
          id?: string
          league_member_id: string
          purchase_price?: number
          slot_type?: Database["public"]["Enums"]["slot_type"]
        }
        Update: {
          acquired_via?: Database["public"]["Enums"]["acquired_via"]
          active?: boolean
          athlete_id?: string
          created_at?: string
          id?: string
          league_member_id?: string
          purchase_price?: number
          slot_type?: Database["public"]["Enums"]["slot_type"]
        }
        Relationships: [
          {
            foreignKeyName: "roster_slots_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "roster_slots_league_member_id_fkey"
            columns: ["league_member_id"]
            isOneToOne: false
            referencedRelation: "league_members"
            referencedColumns: ["id"]
          },
        ]
      }
      score_entries: {
        Row: {
          athlete_id: string
          breakdown: Json | null
          created_at: string
          id: string
          league_id: string
          match_id: string
          points_earned: number
        }
        Insert: {
          athlete_id: string
          breakdown?: Json | null
          created_at?: string
          id?: string
          league_id: string
          match_id: string
          points_earned?: number
        }
        Update: {
          athlete_id?: string
          breakdown?: Json | null
          created_at?: string
          id?: string
          league_id?: string
          match_id?: string
          points_earned?: number
        }
        Relationships: [
          {
            foreignKeyName: "score_entries_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "score_entries_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "score_entries_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      score_imports: {
        Row: {
          created_at: string
          id: string
          imported_by_user_id: string
          league_id: string
          parsed_results: Json | null
          raw_text: string
          status: string
        }
        Insert: {
          created_at?: string
          id?: string
          imported_by_user_id: string
          league_id: string
          parsed_results?: Json | null
          raw_text: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          imported_by_user_id?: string
          league_id?: string
          parsed_results?: Json | null
          raw_text?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "score_imports_imported_by_user_id_fkey"
            columns: ["imported_by_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "score_imports_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
        ]
      }
      trade_athletes: {
        Row: {
          athlete_id: string
          created_at: string
          from_member_id: string
          id: string
          trade_proposal_id: string
        }
        Insert: {
          athlete_id: string
          created_at?: string
          from_member_id: string
          id?: string
          trade_proposal_id: string
        }
        Update: {
          athlete_id?: string
          created_at?: string
          from_member_id?: string
          id?: string
          trade_proposal_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trade_athletes_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trade_athletes_from_member_id_fkey"
            columns: ["from_member_id"]
            isOneToOne: false
            referencedRelation: "league_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trade_athletes_trade_proposal_id_fkey"
            columns: ["trade_proposal_id"]
            isOneToOne: false
            referencedRelation: "trade_proposals"
            referencedColumns: ["id"]
          },
        ]
      }
      trade_proposals: {
        Row: {
          created_at: string
          credits_from_proposer: number
          credits_from_target: number
          expires_at: string
          id: string
          league_id: string
          proposer_member_id: string
          status: string
          target_member_id: string
        }
        Insert: {
          created_at?: string
          credits_from_proposer?: number
          credits_from_target?: number
          expires_at?: string
          id?: string
          league_id: string
          proposer_member_id: string
          status?: string
          target_member_id: string
        }
        Update: {
          created_at?: string
          credits_from_proposer?: number
          credits_from_target?: number
          expires_at?: string
          id?: string
          league_id?: string
          proposer_member_id?: string
          status?: string
          target_member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trade_proposals_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trade_proposals_proposer_member_id_fkey"
            columns: ["proposer_member_id"]
            isOneToOne: false
            referencedRelation: "league_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trade_proposals_target_member_id_fkey"
            columns: ["target_member_id"]
            isOneToOne: false
            referencedRelation: "league_members"
            referencedColumns: ["id"]
          },
        ]
      }
      trade_votes: {
        Row: {
          created_at: string
          id: string
          trade_proposal_id: string
          vote: boolean
          voter_member_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          trade_proposal_id: string
          vote: boolean
          voter_member_id: string
        }
        Update: {
          created_at?: string
          id?: string
          trade_proposal_id?: string
          vote?: boolean
          voter_member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trade_votes_trade_proposal_id_fkey"
            columns: ["trade_proposal_id"]
            isOneToOne: false
            referencedRelation: "trade_proposals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trade_votes_voter_member_id_fkey"
            columns: ["voter_member_id"]
            isOneToOne: false
            referencedRelation: "league_members"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_join_league: {
        Args: { _league_id: string; _user_id: string }
        Returns: boolean
      }
      get_invitation_by_token: {
        Args: { _token: string }
        Returns: {
          email: string
          expires_at: string
          id: string
          league_id: string
          status: Database["public"]["Enums"]["invitation_status"]
        }[]
      }
      get_league_member_counts: {
        Args: never
        Returns: {
          league_id: string
          member_count: number
        }[]
      }
      is_league_member: {
        Args: { _league_id: string; _user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      acquired_via: "draft" | "trade" | "free_agency"
      event_tier: "major" | "regional" | "minor" | "superfight"
      invitation_status: "pending" | "accepted" | "expired"
      league_status: "pre_draft" | "drafting" | "active" | "completed"
      match_result:
        | "win"
        | "loss"
        | "dq_win"
        | "walkover_win"
        | "bye"
        | "no_show"
      member_role: "commissioner" | "player"
      nomination_status: "active" | "won"
      opponent_tier: "higher" | "same" | "lower" | "famous"
      season_type: "full" | "half" | "event_arc"
      slot_type: "active" | "reserve"
      win_method:
        | "submission"
        | "points_10plus"
        | "points_2_9"
        | "advantages"
        | "ref_decision"
        | "none"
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
    Enums: {
      acquired_via: ["draft", "trade", "free_agency"],
      event_tier: ["major", "regional", "minor", "superfight"],
      invitation_status: ["pending", "accepted", "expired"],
      league_status: ["pre_draft", "drafting", "active", "completed"],
      match_result: ["win", "loss", "dq_win", "walkover_win", "bye", "no_show"],
      member_role: ["commissioner", "player"],
      nomination_status: ["active", "won"],
      opponent_tier: ["higher", "same", "lower", "famous"],
      season_type: ["full", "half", "event_arc"],
      slot_type: ["active", "reserve"],
      win_method: [
        "submission",
        "points_10plus",
        "points_2_9",
        "advantages",
        "ref_decision",
        "none",
      ],
    },
  },
} as const
