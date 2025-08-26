/**
 * Client-side database operations for Smart Meeting Manager
 * 
 * Provides client-side database operations using the browser Supabase client
 * for real-time action item management.
 */

import { createClient } from '@/lib/supabase/client'
import {
  MeetingSchema,
  ActionItemSchema,
  type Meeting,
  type ActionItem,
  type ActionItemStatus
} from '@/lib/schemas'

/**
 * Result type for database operations
 */
export type DatabaseResult<T> = {
  data: T | null
  error: string | null
}

/**
 * Client-side Meeting operations
 */
export class ClientMeetingOperations {
  /**
   * Get meeting by ID
   */
  static async getById(id: string): Promise<DatabaseResult<Meeting>> {
    try {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('meetings')
        .select()
        .eq('id', id)
        .single()

      if (error) {
        return { data: null, error: error.message }
      }

      const validated = MeetingSchema.parse(data)
      return { data: validated, error: null }
    } catch (error) {
      return { data: null, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }
}

/**
 * Client-side Action Item operations
 */
export class ClientActionItemOperations {
  /**
   * Get all action items for a meeting
   */
  static async getByMeetingId(meetingId: string): Promise<DatabaseResult<ActionItem[]>> {
    try {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('action_items')
        .select()
        .eq('meeting_id', meetingId)
        .order('created_at', { ascending: true })

      if (error) {
        return { data: null, error: error.message }
      }

      const validated = data.map(item => ActionItemSchema.parse(item))
      return { data: validated, error: null }
    } catch (error) {
      return { data: null, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Get all action items across all meetings
   */
  static async getAll(): Promise<DatabaseResult<ActionItem[]>> {
    try {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('action_items')
        .select('*')
        .order('created_at', { ascending: false }) // Show newest first for overview

      if (error) {
        return { data: null, error: error.message }
      }

      const validated = data.map(item => ActionItemSchema.parse(item))
      return { data: validated, error: null }
    } catch (error) {
      return { data: null, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Update action item status
   */
  static async updateStatus(id: string, status: ActionItemStatus): Promise<DatabaseResult<ActionItem>> {
    try {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('action_items')
        .update({ status })
        .eq('id', id)
        .select()
        .single()

      if (error) {
        return { data: null, error: error.message }
      }

      const validated = ActionItemSchema.parse(data)
      return { data: validated, error: null }
    } catch (error) {
      return { data: null, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Update action item fields
   */
  static async update(id: string, updates: { description?: string; assignee?: string }): Promise<DatabaseResult<ActionItem>> {
    try {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('action_items')
        .update(updates)
        .eq('id', id)
        .select()
        .single()

      if (error) {
        return { data: null, error: error.message }
      }

      const validated = ActionItemSchema.parse(data)
      return { data: validated, error: null }
    } catch (error) {
      return { data: null, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }
}