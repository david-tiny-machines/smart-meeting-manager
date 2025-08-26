/**
 * Supabase Database Types
 * 
 * This file contains TypeScript types for your Supabase database schema.
 * 
 * To generate types from your actual database schema, run:
 * npx supabase gen types typescript --project-id YOUR_PROJECT_ID --schema public > src/lib/supabase/types.ts
 * 
 * For now, we'll use a basic schema that can be extended as needed.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

/**
 * Database schema definition
 * 
 * This represents the structure of your Supabase database.
 * Update this interface as you add tables and columns.
 */
export interface Database {
  public: {
    Tables: {
      meetings: {
        Row: {
          id: string
          title: string
          date: string
          transcript: string
          created_at: string
        }
        Insert: {
          id?: string
          title: string
          date?: string
          transcript: string
          created_at?: string
        }
        Update: {
          id?: string
          title?: string
          date?: string
          transcript?: string
          created_at?: string
        }
        Relationships: []
      }
      action_items: {
        Row: {
          id: string
          meeting_id: string
          description: string
          assignee: string
          due_date: string | null
          status: 'not_started' | 'in_progress' | 'done'
          confidence_score: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          meeting_id: string
          description: string
          assignee: string
          due_date?: string | null
          status?: 'not_started' | 'in_progress' | 'done'
          confidence_score?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          meeting_id?: string
          description?: string
          assignee?: string
          due_date?: string | null
          status?: 'not_started' | 'in_progress' | 'done'
          confidence_score?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "action_items_meeting_id_fkey"
            columns: ["meeting_id"]
            referencedRelation: "meetings"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      // Database views go here
      [_ in never]: never
    }
    Functions: {
      // Database functions go here
      [_ in never]: never
    }
    Enums: {
      // Database enums go here
      [_ in never]: never
    }
    CompositeTypes: {
      // Composite types go here
      [_ in never]: never
    }
  }
}

/**
 * Type aliases for common Supabase types
 */
export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row']

export type TablesInsert<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Insert']

export type TablesUpdate<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Update']

/**
 * Meeting type for Smart Meeting Manager
 */
export type Meeting = Tables<'meetings'>

/**
 * ActionItem type for Smart Meeting Manager
 */
export type ActionItem = Tables<'action_items'>

/**
 * Status type for action items
 */
export type ActionItemStatus = 'not_started' | 'in_progress' | 'done'

/**
 * Auth user type from Supabase Auth
 */
export type User = {
  id: string
  email?: string
  user_metadata: {
    full_name?: string
    avatar_url?: string
    [key: string]: unknown
  }
  app_metadata: {
    provider?: string
    providers?: string[]
    [key: string]: unknown
  }
  aud: string
  created_at: string
  updated_at?: string
  email_confirmed_at?: string
  phone_confirmed_at?: string
  confirmation_sent_at?: string
  recovery_sent_at?: string
  email_change_sent_at?: string
  new_email?: string
  invited_at?: string
  action_link?: string
  role?: string
}