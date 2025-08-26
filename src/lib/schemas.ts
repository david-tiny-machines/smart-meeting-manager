/**
 * Zod Validation Schemas for Smart Meeting Manager
 * 
 * These schemas provide runtime validation for meeting and action item data,
 * ensuring type safety beyond TypeScript compile-time checks.
 */

import { z } from 'zod'

/**
 * Status enum schema for action items
 */
export const ActionItemStatusSchema = z.enum(['not_started', 'in_progress', 'done'])

/**
 * Meeting schema for database operations
 */
export const MeetingSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().min(1, 'Meeting title is required').max(255, 'Title too long'),
  date: z.string().optional(), // ISO string format - allow any string format from DB
  transcript: z.string().min(10, 'Transcript must be at least 10 characters'),
  created_at: z.string().optional() // Allow any string format from DB
})

/**
 * Action item schema for database operations
 */
export const ActionItemSchema = z.object({
  id: z.string().uuid().optional(),
  meeting_id: z.string().uuid('Invalid meeting ID'),
  description: z.string().min(1, 'Description is required').max(500, 'Description too long'),
  assignee: z.string().min(1, 'Assignee is required').max(100, 'Assignee name too long'),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)').nullable().optional(),
  status: ActionItemStatusSchema.default('not_started'),
  confidence_score: z.number().min(0).max(1).default(1.0),
  created_at: z.string().optional(), // Allow any string format from DB
  updated_at: z.string().optional() // Allow any string format from DB
})

/**
 * Schema for creating a new meeting (insert operation)
 */
export const CreateMeetingSchema = MeetingSchema.omit({
  id: true,
  created_at: true
})

/**
 * Schema for updating an existing meeting
 */
export const UpdateMeetingSchema = MeetingSchema.partial().omit({
  id: true,
  created_at: true
})

/**
 * Schema for creating a new action item (insert operation)
 */
export const CreateActionItemSchema = ActionItemSchema.omit({
  id: true,
  created_at: true,
  updated_at: true
}).partial({
  status: true,
  confidence_score: true,
  due_date: true
})

/**
 * Schema for updating an existing action item
 */
export const UpdateActionItemSchema = ActionItemSchema.partial().omit({
  id: true,
  meeting_id: true,
  created_at: true,
  updated_at: true
})

/**
 * Schema for file upload validation
 */
export const FileUploadSchema = z.object({
  name: z.string().min(1, 'Filename is required'),
  size: z.number().max(10 * 1024 * 1024, 'File size must be less than 10MB'),
  type: z.string().refine(
    (type) => ['text/plain', 'application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(type),
    'Only .txt, .pdf, and .docx files are supported'
  )
})

/**
 * Schema for AI extraction response
 */
export const AIExtractionSchema = z.object({
  action_items: z.array(z.object({
    description: z.string().min(1),
    assignee: z.string().min(1),
    confidence_score: z.number().min(0).max(1),
    due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional()
  }))
})

/**
 * Type inference from schemas
 */
export type Meeting = z.infer<typeof MeetingSchema>
export type ActionItem = z.infer<typeof ActionItemSchema>
export type CreateMeeting = z.infer<typeof CreateMeetingSchema>
export type UpdateMeeting = z.infer<typeof UpdateMeetingSchema>
export type CreateActionItem = z.infer<typeof CreateActionItemSchema>
export type UpdateActionItem = z.infer<typeof UpdateActionItemSchema>
export type ActionItemStatus = z.infer<typeof ActionItemStatusSchema>
export type FileUpload = z.infer<typeof FileUploadSchema>
export type AIExtraction = z.infer<typeof AIExtractionSchema>