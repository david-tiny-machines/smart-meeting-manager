/**
 * Client-side AI service for transcript processing
 * Handles communication with the server-side Claude API integration
 */

export interface ExtractTranscriptRequest {
  transcript: string
  meetingTitle?: string
  meetingDate?: string
}

export interface ExtractedActionItem {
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

export interface ExtractedMeeting {
  id: string
  title: string
  date: string
  transcript: string
  created_at: string
}

export interface ExtractTranscriptResponse {
  success: boolean
  meeting: ExtractedMeeting
  actionItems: ExtractedActionItem[]
  extractedCount: number
  savedCount: number
}

export interface ExtractTranscriptError {
  error: string
}

/**
 * Extract action items from a meeting transcript using AI
 */
export async function extractTranscript(
  request: ExtractTranscriptRequest
): Promise<ExtractTranscriptResponse> {
  try {
    const response = await fetch('/api/transcripts/extract', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || `HTTP ${response.status}`)
    }

    return data as ExtractTranscriptResponse
  } catch (error) {
    console.error('Failed to extract transcript:', error)
    throw error
  }
}

/**
 * Validate transcript before processing
 */
export function validateTranscript(transcript: string): { valid: boolean; error?: string } {
  if (!transcript || typeof transcript !== 'string') {
    return { valid: false, error: 'Transcript is required' }
  }

  if (transcript.trim().length < 50) {
    return { valid: false, error: 'Transcript too short (minimum 50 characters)' }
  }

  if (transcript.length > 100000) {
    return { valid: false, error: 'Transcript too long (maximum 100,000 characters)' }
  }

  return { valid: true }
}

/**
 * Extract basic meeting info from transcript (simple heuristics)
 */
export function extractMeetingInfo(transcript: string): {
  suggestedTitle: string
  possibleDate?: string
} {
  const lines = transcript.split('\n').filter(line => line.trim())
  const firstLine = lines[0]?.trim() || ''
  
  // Try to extract a title from the first line or look for meeting-like patterns
  const titleMatch = firstLine.match(/^(.*(?:meeting|call|standup|sync|review).*)/i)
  const suggestedTitle = titleMatch?.[1] || 'Meeting Transcript'

  // Look for date patterns in the transcript
  const datePatterns = [
    /\b(\d{1,2}\/\d{1,2}\/\d{4})\b/,
    /\b(\d{4}-\d{2}-\d{2})\b/,
    /\b((january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2},?\s+\d{4})/i
  ]

  let possibleDate: string | undefined
  for (const pattern of datePatterns) {
    const match = transcript.match(pattern)
    if (match) {
      possibleDate = match[1]
      break
    }
  }

  return { suggestedTitle, possibleDate }
}

/**
 * Format confidence score for display
 */
export function formatConfidenceScore(score: number): {
  percentage: string
  level: 'high' | 'medium' | 'low'
  showWarning: boolean
} {
  const percentage = Math.round(score * 100)
  const level = score >= 0.8 ? 'high' : score >= 0.7 ? 'medium' : 'low'
  const showWarning = score < 0.7

  return {
    percentage: `${percentage}%`,
    level,
    showWarning
  }
}