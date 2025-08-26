import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  extractTranscript,
  validateTranscript,
  extractMeetingInfo,
  formatConfidenceScore,
  type ExtractTranscriptResponse,
  type ExtractTranscriptError
} from '../ai-service'

// Mock fetch globally
const mockFetch = vi.fn()
global.fetch = mockFetch

describe('AI Service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('extractTranscript', () => {
    it('should successfully extract action items', async () => {
      const mockResponse: ExtractTranscriptResponse = {
        success: true,
        meeting: {
          id: 'meeting-123',
          title: 'Test Meeting',
          date: '2024-01-15T10:00:00Z',
          transcript: 'Meeting transcript content',
          created_at: '2024-01-15T10:00:00Z'
        },
        actionItems: [
          {
            id: 'action-1',
            meeting_id: 'meeting-123',
            description: 'Complete the quarterly report',
            assignee: 'John Smith',
            due_date: '2024-01-30',
            status: 'not_started',
            confidence_score: 0.9,
            created_at: '2024-01-15T10:00:00Z',
            updated_at: '2024-01-15T10:00:00Z'
          }
        ],
        extractedCount: 1,
        savedCount: 1
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      })

      const result = await extractTranscript({
        transcript: 'John needs to complete the quarterly report by January 30th.',
        meetingTitle: 'Test Meeting',
        meetingDate: '2024-01-15'
      })

      expect(mockFetch).toHaveBeenCalledWith('/api/transcripts/extract', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          transcript: 'John needs to complete the quarterly report by January 30th.',
          meetingTitle: 'Test Meeting',
          meetingDate: '2024-01-15'
        })
      })

      expect(result).toEqual(mockResponse)
    })

    it('should handle API errors', async () => {
      const mockError: ExtractTranscriptError = {
        error: 'Transcript is required and must be a string'
      }

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => mockError
      })

      await expect(extractTranscript({ transcript: '' }))
        .rejects.toThrow('Transcript is required and must be a string')
    })

    it('should handle network errors', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'))

      await expect(extractTranscript({ transcript: 'test' }))
        .rejects.toThrow('Network error')
    })

    it('should handle HTTP errors without error message', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({})
      })

      await expect(extractTranscript({ transcript: 'test' }))
        .rejects.toThrow('HTTP 500')
    })
  })

  describe('validateTranscript', () => {
    it('should accept valid transcript', () => {
      const validTranscript = 'This is a meeting transcript with enough content to be valid for processing.'
      const result = validateTranscript(validTranscript)
      expect(result.valid).toBe(true)
      expect(result.error).toBeUndefined()
    })

    it('should reject empty transcript', () => {
      const result = validateTranscript('')
      expect(result.valid).toBe(false)
      expect(result.error).toBe('Transcript is required')
    })

    it('should reject non-string transcript', () => {
      const result = validateTranscript(null as unknown as string)
      expect(result.valid).toBe(false)
      expect(result.error).toBe('Transcript is required')
    })

    it('should reject transcript that is too short', () => {
      const shortTranscript = 'Too short'
      const result = validateTranscript(shortTranscript)
      expect(result.valid).toBe(false)
      expect(result.error).toBe('Transcript too short (minimum 50 characters)')
    })

    it('should reject transcript that is too long', () => {
      const longTranscript = 'A'.repeat(100001)
      const result = validateTranscript(longTranscript)
      expect(result.valid).toBe(false)
      expect(result.error).toBe('Transcript too long (maximum 100,000 characters)')
    })

    it('should accept transcript at minimum length', () => {
      const minTranscript = 'A'.repeat(50)
      const result = validateTranscript(minTranscript)
      expect(result.valid).toBe(true)
    })

    it('should accept transcript at maximum length', () => {
      const maxTranscript = 'A'.repeat(100000)
      const result = validateTranscript(maxTranscript)
      expect(result.valid).toBe(true)
    })
  })

  describe('extractMeetingInfo', () => {
    it('should extract title from meeting-related first line', () => {
      const transcript = 'Weekly Team Meeting\nJohn: Let\'s start with updates...'
      const result = extractMeetingInfo(transcript)
      expect(result.suggestedTitle).toBe('Weekly Team Meeting')
    })

    it('should use default title when no meeting pattern found', () => {
      const transcript = 'Just some random text\nMore content here...'
      const result = extractMeetingInfo(transcript)
      expect(result.suggestedTitle).toBe('Meeting Transcript')
    })

    it('should extract date in MM/DD/YYYY format', () => {
      const transcript = 'Meeting on 01/15/2024\nDiscussion about project...'
      const result = extractMeetingInfo(transcript)
      expect(result.possibleDate).toBe('01/15/2024')
    })

    it('should extract date in YYYY-MM-DD format', () => {
      const transcript = 'Meeting on 2024-01-15\nDiscussion about project...'
      const result = extractMeetingInfo(transcript)
      expect(result.possibleDate).toBe('2024-01-15')
    })

    it('should extract date in month name format', () => {
      const transcript = 'Meeting on January 15, 2024\nDiscussion about project...'
      const result = extractMeetingInfo(transcript)
      expect(result.possibleDate).toBe('January 15, 2024')
    })

    it('should return undefined date when no date pattern found', () => {
      const transcript = 'Meeting with no date\nDiscussion about project...'
      const result = extractMeetingInfo(transcript)
      expect(result.possibleDate).toBeUndefined()
    })

    it('should handle empty transcript', () => {
      const result = extractMeetingInfo('')
      expect(result.suggestedTitle).toBe('Meeting Transcript')
      expect(result.possibleDate).toBeUndefined()
    })
  })

  describe('formatConfidenceScore', () => {
    it('should format high confidence score', () => {
      const result = formatConfidenceScore(0.85)
      expect(result.percentage).toBe('85%')
      expect(result.level).toBe('high')
      expect(result.showWarning).toBe(false)
    })

    it('should format medium confidence score', () => {
      const result = formatConfidenceScore(0.75)
      expect(result.percentage).toBe('75%')
      expect(result.level).toBe('medium')
      expect(result.showWarning).toBe(false)
    })

    it('should format low confidence score with warning', () => {
      const result = formatConfidenceScore(0.6)
      expect(result.percentage).toBe('60%')
      expect(result.level).toBe('low')
      expect(result.showWarning).toBe(true)
    })

    it('should handle perfect score', () => {
      const result = formatConfidenceScore(1.0)
      expect(result.percentage).toBe('100%')
      expect(result.level).toBe('high')
      expect(result.showWarning).toBe(false)
    })

    it('should handle zero score', () => {
      const result = formatConfidenceScore(0.0)
      expect(result.percentage).toBe('0%')
      expect(result.level).toBe('low')
      expect(result.showWarning).toBe(true)
    })

    it('should round percentage correctly', () => {
      const result = formatConfidenceScore(0.876)
      expect(result.percentage).toBe('88%')
    })

    it('should show warning exactly at threshold', () => {
      const result = formatConfidenceScore(0.69)
      expect(result.showWarning).toBe(true)
      
      const result2 = formatConfidenceScore(0.7)
      expect(result2.showWarning).toBe(false)
    })
  })
})