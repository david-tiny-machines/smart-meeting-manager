import { NextRequest, NextResponse } from 'next/server'
import { Anthropic } from '@anthropic-ai/sdk'
import { createClient } from '@/lib/supabase/server'
import { CreateActionItem, CreateMeetingSchema, CreateActionItemSchema } from '@/lib/schemas'

// Initialize Anthropic client
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
})

/**
 * AI prompt for extracting action items from meeting transcripts
 */
const EXTRACTION_PROMPT = `You are an AI assistant that extracts action items from meeting transcripts. 

Please analyze the following meeting transcript and extract all action items, commitments, and tasks mentioned. For each action item, provide:

1. A clear, concise description of what needs to be done
2. The person assigned or responsible (extract from context, use "Unassigned" if unclear)
3. A confidence score from 0.0 to 1.0 indicating how certain you are about the assignment and description
4. A due date if explicitly mentioned (ISO format YYYY-MM-DD, or null if not specified)

Return the result as a JSON array with this exact structure:
[
  {
    "description": "Complete the quarterly sales report",
    "assignee": "John Smith",
    "confidence_score": 0.9,
    "due_date": "2024-03-15"
  }
]

Guidelines:
- Only extract clear action items, not general discussion points
- Be conservative with assignments - if unclear who is responsible, use "Unassigned"
- Set confidence_score < 0.7 if there's ambiguity in the task or assignment
- Include follow-up tasks and commitments made during the meeting
- Ignore past or completed items mentioned in the transcript

Meeting transcript:
`

export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const body = await request.json()
    const { transcript, meetingTitle, meetingDate } = body

    // Validate required fields
    if (!transcript || typeof transcript !== 'string') {
      return NextResponse.json(
        { error: 'Transcript is required and must be a string' },
        { status: 400 }
      )
    }

    if (transcript.length > 100000) {
      return NextResponse.json(
        { error: 'Transcript too long (max 100,000 characters)' },
        { status: 400 }
      )
    }

    // Check for Anthropic API key
    if (!process.env.ANTHROPIC_API_KEY) {
      console.error('ANTHROPIC_API_KEY not configured')
      return NextResponse.json(
        { error: 'AI service not configured' },
        { status: 500 }
      )
    }

    // Call Claude API for extraction
    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 4000,
      temperature: 0.1,
      messages: [
        {
          role: 'user',
          content: EXTRACTION_PROMPT + transcript
        }
      ]
    })

    // Parse Claude's response
    const responseText = message.content[0].type === 'text' ? message.content[0].text : ''
    
    // Extract JSON from response (Claude sometimes adds explanation text)
    const jsonMatch = responseText.match(/\[[\s\S]*\]/)
    if (!jsonMatch) {
      throw new Error('Could not parse JSON from AI response')
    }

    const extractedItems = JSON.parse(jsonMatch[0])
    
    // Validate extracted items structure
    if (!Array.isArray(extractedItems)) {
      throw new Error('AI response is not an array')
    }

    // Create Supabase client
    const supabase = await createClient()

    // Prepare meeting data
    const meetingData = {
      title: meetingTitle || `Meeting from ${new Date().toLocaleDateString()}`,
      date: meetingDate ? new Date(meetingDate).toISOString() : new Date().toISOString(),
      transcript: transcript
    }

    // Validate meeting data
    const validatedMeetingData = CreateMeetingSchema.parse(meetingData)

    // Insert meeting record
    const { data: meeting, error: meetingError } = await supabase
      .from('meetings')
      .insert(validatedMeetingData)
      .select()
      .single()

    if (meetingError || !meeting) {
      console.error('Failed to create meeting:', meetingError)
      return NextResponse.json(
        { error: 'Failed to create meeting record' },
        { status: 500 }
      )
    }

    // Prepare and validate action items
    const actionItems: CreateActionItem[] = []
    
    for (const item of extractedItems) {
      try {
        const actionItem = {
          meeting_id: meeting.id,
          description: item.description || 'No description provided',
          assignee: item.assignee || 'Unassigned',
          due_date: item.due_date || null,
          confidence_score: Math.min(Math.max(item.confidence_score || 0.5, 0.0), 1.0),
          status: 'not_started' as const
        }

        // Validate each action item
        const validatedActionItem = CreateActionItemSchema.parse(actionItem)
        actionItems.push(validatedActionItem)
      } catch (validationError) {
        console.warn('Invalid action item skipped:', item, validationError)
        // Skip invalid items but continue processing others
      }
    }

    // Insert action items
    let insertedActionItems = []
    if (actionItems.length > 0) {
      const { data: actionItemsData, error: actionItemsError } = await supabase
        .from('action_items')
        .insert(actionItems)
        .select()

      if (actionItemsError) {
        console.error('Failed to create action items:', actionItemsError)
        return NextResponse.json(
          { error: 'Failed to create action items' },
          { status: 500 }
        )
      }

      insertedActionItems = actionItemsData || []
    }

    // Return success response
    return NextResponse.json({
      success: true,
      meeting: meeting,
      actionItems: insertedActionItems,
      extractedCount: extractedItems.length,
      savedCount: insertedActionItems.length
    })

  } catch (error) {
    console.error('Transcript extraction failed:', error)
    
    // Handle specific error types
    if (error instanceof SyntaxError && error.message.includes('JSON')) {
      return NextResponse.json(
        { error: 'Failed to parse AI response' },
        { status: 500 }
      )
    }

    if (error instanceof Error && error.message.includes('API key')) {
      return NextResponse.json(
        { error: 'AI service authentication failed' },
        { status: 500 }
      )
    }

    return NextResponse.json(
      { error: 'Internal server error during transcript processing' },
      { status: 500 }
    )
  }
}