/**
 * Tests for Zod validation schemas
 */

import { describe, it, expect } from 'vitest'
import {
  MeetingSchema,
  ActionItemSchema,
  CreateMeetingSchema,
  FileUploadSchema,
  AIExtractionSchema,
  ActionItemStatusSchema
} from '../schemas'

describe('ActionItemStatusSchema', () => {
  it('should validate valid status values', () => {
    expect(ActionItemStatusSchema.parse('not_started')).toBe('not_started')
    expect(ActionItemStatusSchema.parse('in_progress')).toBe('in_progress')
    expect(ActionItemStatusSchema.parse('done')).toBe('done')
  })

  it('should reject invalid status values', () => {
    expect(() => ActionItemStatusSchema.parse('invalid')).toThrow()
    expect(() => ActionItemStatusSchema.parse('')).toThrow()
    expect(() => ActionItemStatusSchema.parse(null)).toThrow()
  })
})

describe('MeetingSchema', () => {
  const validMeeting = {
    id: '123e4567-e89b-12d3-a456-426614174000',
    title: 'Weekly Team Meeting',
    date: '2024-01-15T10:00:00.000Z',
    transcript: 'This is a sample meeting transcript with enough content.',
    created_at: '2024-01-15T10:00:00.000Z'
  }

  it('should validate a valid meeting', () => {
    expect(() => MeetingSchema.parse(validMeeting)).not.toThrow()
  })

  it('should reject meeting with short transcript', () => {
    expect(() => MeetingSchema.parse({
      ...validMeeting,
      transcript: 'short'
    })).toThrow()
  })

  it('should reject meeting with empty title', () => {
    expect(() => MeetingSchema.parse({
      ...validMeeting,
      title: ''
    })).toThrow()
  })

  it('should reject meeting with title too long', () => {
    expect(() => MeetingSchema.parse({
      ...validMeeting,
      title: 'a'.repeat(256)
    })).toThrow()
  })
})

describe('CreateMeetingSchema', () => {
  it('should validate meeting data for creation', () => {
    const createData = {
      title: 'New Meeting',
      transcript: 'This is a sample transcript for testing purposes.'
    }
    
    expect(() => CreateMeetingSchema.parse(createData)).not.toThrow()
  })

  it('should allow optional date field', () => {
    const createData = {
      title: 'New Meeting',
      date: '2024-01-15T10:00:00.000Z',
      transcript: 'This is a sample transcript for testing purposes.'
    }
    
    expect(() => CreateMeetingSchema.parse(createData)).not.toThrow()
  })
})

describe('ActionItemSchema', () => {
  const validActionItem = {
    id: '123e4567-e89b-12d3-a456-426614174000',
    meeting_id: '123e4567-e89b-12d3-a456-426614174001',
    description: 'Complete the project proposal',
    assignee: 'John Doe',
    due_date: '2024-01-20',
    status: 'not_started' as const,
    confidence_score: 0.85,
    created_at: '2024-01-15T10:00:00.000Z',
    updated_at: '2024-01-15T10:00:00.000Z'
  }

  it('should validate a valid action item', () => {
    expect(() => ActionItemSchema.parse(validActionItem)).not.toThrow()
  })

  it('should reject action item with empty description', () => {
    expect(() => ActionItemSchema.parse({
      ...validActionItem,
      description: ''
    })).toThrow()
  })

  it('should reject action item with empty assignee', () => {
    expect(() => ActionItemSchema.parse({
      ...validActionItem,
      assignee: ''
    })).toThrow()
  })

  it('should reject action item with invalid confidence score', () => {
    expect(() => ActionItemSchema.parse({
      ...validActionItem,
      confidence_score: 1.5
    })).toThrow()
    
    expect(() => ActionItemSchema.parse({
      ...validActionItem,
      confidence_score: -0.1
    })).toThrow()
  })

  it('should allow null due_date', () => {
    expect(() => ActionItemSchema.parse({
      ...validActionItem,
      due_date: null
    })).not.toThrow()
  })

  it('should reject invalid due_date format', () => {
    expect(() => ActionItemSchema.parse({
      ...validActionItem,
      due_date: '2024/01/20'
    })).toThrow()
  })

  it('should use default values', () => {
    const minimal = {
      meeting_id: '123e4567-e89b-12d3-a456-426614174001',
      description: 'Test task',
      assignee: 'Test User'
    }
    
    const result = ActionItemSchema.parse(minimal)
    expect(result.status).toBe('not_started')
    expect(result.confidence_score).toBe(1.0)
  })
})

describe('FileUploadSchema', () => {
  it('should validate supported file types', () => {
    const files = [
      { name: 'transcript.txt', size: 1024, type: 'text/plain' },
      { name: 'meeting.pdf', size: 2048, type: 'application/pdf' },
      { name: 'notes.docx', size: 4096, type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }
    ]
    
    files.forEach(file => {
      expect(() => FileUploadSchema.parse(file)).not.toThrow()
    })
  })

  it('should reject unsupported file types', () => {
    const file = {
      name: 'image.jpg',
      size: 1024,
      type: 'image/jpeg'
    }
    
    expect(() => FileUploadSchema.parse(file)).toThrow()
  })

  it('should reject files over size limit', () => {
    const file = {
      name: 'large.txt',
      size: 11 * 1024 * 1024, // 11MB
      type: 'text/plain'
    }
    
    expect(() => FileUploadSchema.parse(file)).toThrow()
  })
})

describe('AIExtractionSchema', () => {
  it('should validate AI extraction response', () => {
    const extraction = {
      action_items: [
        {
          description: 'Review the quarterly report',
          assignee: 'Alice Smith',
          confidence_score: 0.9,
          due_date: '2024-01-25'
        },
        {
          description: 'Schedule follow-up meeting',
          assignee: 'Bob Johnson',
          confidence_score: 0.75
        }
      ]
    }
    
    expect(() => AIExtractionSchema.parse(extraction)).not.toThrow()
  })

  it('should reject extraction with invalid action items', () => {
    const extraction = {
      action_items: [
        {
          description: '',
          assignee: 'Alice Smith',
          confidence_score: 0.9
        }
      ]
    }
    
    expect(() => AIExtractionSchema.parse(extraction)).toThrow()
  })
})