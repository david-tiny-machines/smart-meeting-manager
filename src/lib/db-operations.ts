/**
 * Database Operations for Smart Meeting Manager
 * 
 * Provides typed, validated database operations for meetings and action items.
 * Uses Zod schemas for runtime validation and proper error handling.
 */

import { createClient } from '@/lib/supabase/server'
import {
  MeetingSchema,
  ActionItemSchema,
  CreateMeetingSchema,
  UpdateMeetingSchema,
  CreateActionItemSchema,
  UpdateActionItemSchema,
  type Meeting,
  type ActionItem,
  type CreateMeeting,
  type UpdateMeeting,
  type CreateActionItem,
  type UpdateActionItem,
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
 * Meeting database operations
 */
export class MeetingOperations {
  /**
   * Create a new meeting
   */
  static async create(meeting: CreateMeeting): Promise<DatabaseResult<Meeting>> {
    try {
      // Validate input data
      const validated = CreateMeetingSchema.parse(meeting)
      
      const supabase = await createClient()
      const { data, error } = await supabase
        .from('meetings')
        .insert(validated)
        .select()
        .single()

      if (error) {
        return { data: null, error: error.message }
      }

      // Validate returned data
      const validatedResult = MeetingSchema.parse(data)
      return { data: validatedResult, error: null }
    } catch (error) {
      return { data: null, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Get meeting by ID
   */
  static async getById(id: string): Promise<DatabaseResult<Meeting>> {
    try {
      const supabase = await createClient()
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

  /**
   * Update meeting
   */
  static async update(id: string, updates: UpdateMeeting): Promise<DatabaseResult<Meeting>> {
    try {
      const validated = UpdateMeetingSchema.parse(updates)
      
      const supabase = await createClient()
      const { data, error } = await supabase
        .from('meetings')
        .update(validated)
        .eq('id', id)
        .select()
        .single()

      if (error) {
        return { data: null, error: error.message }
      }

      const validatedResult = MeetingSchema.parse(data)
      return { data: validatedResult, error: null }
    } catch (error) {
      return { data: null, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Delete meeting
   */
  static async delete(id: string): Promise<DatabaseResult<null>> {
    try {
      const supabase = await createClient()
      const { error } = await supabase
        .from('meetings')
        .delete()
        .eq('id', id)

      if (error) {
        return { data: null, error: error.message }
      }

      return { data: null, error: null }
    } catch (error) {
      return { data: null, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }
}

/**
 * Action Item database operations
 */
export class ActionItemOperations {
  /**
   * Create a new action item
   */
  static async create(actionItem: CreateActionItem): Promise<DatabaseResult<ActionItem>> {
    try {
      const validated = CreateActionItemSchema.parse(actionItem)
      
      const supabase = await createClient()
      const { data, error } = await supabase
        .from('action_items')
        .insert(validated)
        .select()
        .single()

      if (error) {
        return { data: null, error: error.message }
      }

      const validatedResult = ActionItemSchema.parse(data)
      return { data: validatedResult, error: null }
    } catch (error) {
      return { data: null, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Create multiple action items for a meeting
   */
  static async createMany(actionItems: CreateActionItem[]): Promise<DatabaseResult<ActionItem[]>> {
    try {
      const validated = actionItems.map(item => CreateActionItemSchema.parse(item))
      
      const supabase = await createClient()
      const { data, error } = await supabase
        .from('action_items')
        .insert(validated)
        .select()

      if (error) {
        return { data: null, error: error.message }
      }

      const validatedResults = data.map(item => ActionItemSchema.parse(item))
      return { data: validatedResults, error: null }
    } catch (error) {
      return { data: null, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Get all action items for a meeting
   */
  static async getByMeetingId(meetingId: string): Promise<DatabaseResult<ActionItem[]>> {
    try {
      const supabase = await createClient()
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
   * Update action item status
   */
  static async updateStatus(id: string, status: ActionItemStatus): Promise<DatabaseResult<ActionItem>> {
    try {
      const supabase = await createClient()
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
   * Update action item
   */
  static async update(id: string, updates: UpdateActionItem): Promise<DatabaseResult<ActionItem>> {
    try {
      const validated = UpdateActionItemSchema.parse(updates)
      
      const supabase = await createClient()
      const { data, error } = await supabase
        .from('action_items')
        .update(validated)
        .eq('id', id)
        .select()
        .single()

      if (error) {
        return { data: null, error: error.message }
      }

      const validatedResult = ActionItemSchema.parse(data)
      return { data: validatedResult, error: null }
    } catch (error) {
      return { data: null, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Delete action item
   */
  static async delete(id: string): Promise<DatabaseResult<null>> {
    try {
      const supabase = await createClient()
      const { error } = await supabase
        .from('action_items')
        .delete()
        .eq('id', id)

      if (error) {
        return { data: null, error: error.message }
      }

      return { data: null, error: null }
    } catch (error) {
      return { data: null, error: error instanceof Error ? error.message : 'Unknown error' }
    }
  }

  /**
   * Get action items by status
   */
  static async getByStatus(meetingId: string, status: ActionItemStatus): Promise<DatabaseResult<ActionItem[]>> {
    try {
      const supabase = await createClient()
      const { data, error } = await supabase
        .from('action_items')
        .select()
        .eq('meeting_id', meetingId)
        .eq('status', status)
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
}