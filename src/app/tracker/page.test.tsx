/**
 * Tests for the Tracker Page component
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useSearchParams } from 'next/navigation'
import TrackerPage from './page'
import { ClientActionItemOperations, ClientMeetingOperations } from '@/lib/client-db'

// Mock Next.js hooks
vi.mock('next/navigation', () => ({
  useSearchParams: vi.fn()
}))

// Mock client database operations
vi.mock('@/lib/client-db', () => ({
  ClientMeetingOperations: {
    getById: vi.fn()
  },
  ClientActionItemOperations: {
    getByMeetingId: vi.fn(),
    getAll: vi.fn(),
    updateStatus: vi.fn(),
    update: vi.fn()
  }
}))

const mockMeeting = {
  id: 'meeting-1',
  title: 'Test Meeting',
  date: new Date().toISOString(),
  transcript: 'Test transcript',
  created_at: new Date().toISOString()
}

const mockActionItems = [
  {
    id: 'item-1',
    meeting_id: 'meeting-1',
    description: 'Complete the project proposal',
    assignee: 'John Doe',
    status: 'not_started' as const,
    confidence_score: 0.9,
    due_date: '2024-01-15',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'item-2',
    meeting_id: 'meeting-1',
    description: 'Review documentation',
    assignee: 'Jane Smith',
    status: 'in_progress' as const,
    confidence_score: 0.6, // Low confidence
    due_date: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'item-3',
    meeting_id: 'meeting-1',
    description: 'Deploy to production',
    assignee: 'Bob Johnson',
    status: 'done' as const,
    confidence_score: 0.95,
    due_date: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }
]

describe('TrackerPage', () => {
  const createMockSearchParams = (meetingId: string | null = 'meeting-1') => {
    const mockGet = vi.fn().mockReturnValue(meetingId)
    return {
      get: mockGet,
      getAll: vi.fn(),
      has: vi.fn(),
      keys: vi.fn(),
      values: vi.fn(),
      entries: vi.fn(),
      forEach: vi.fn(),
      append: vi.fn(),
      delete: vi.fn(),
      set: vi.fn(),
      sort: vi.fn(),
      toString: vi.fn(),
      size: 0,
      [Symbol.iterator]: vi.fn()
    } as ReturnType<typeof useSearchParams>
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useSearchParams).mockReturnValue(createMockSearchParams('meeting-1'))
    
    // Setup successful database responses by default
    vi.mocked(ClientMeetingOperations.getById).mockResolvedValue({
      data: mockMeeting,
      error: null
    })
    
    vi.mocked(ClientActionItemOperations.getByMeetingId).mockResolvedValue({
      data: mockActionItems,
      error: null
    })
    
    vi.mocked(ClientActionItemOperations.getAll).mockResolvedValue({
      data: mockActionItems,
      error: null
    })
  })

  it('renders loading state initially', () => {
    render(<TrackerPage />)
    expect(screen.getByText('Loading action items...')).toBeInTheDocument()
  })

  it('loads and displays meeting title and action items', async () => {
    render(<TrackerPage />)
    
    await waitFor(() => {
      expect(screen.getByText('Test Meeting')).toBeInTheDocument()
    })
    
    await waitFor(() => {
      expect(screen.getByText('Complete the project proposal')).toBeInTheDocument()
    })
    
    expect(screen.getByText('Review documentation')).toBeInTheDocument()
    expect(screen.getByText('Deploy to production')).toBeInTheDocument()
  })

  it('displays completion stats correctly', async () => {
    render(<TrackerPage />)
    
    await waitFor(() => {
      expect(screen.getByText('1 of 3 tasks complete')).toBeInTheDocument()
    })
    
    // Check filter tab counts
    expect(screen.getByText('All (3)')).toBeInTheDocument()
    expect(screen.getByText('Not Started (1)')).toBeInTheDocument()
    expect(screen.getByText('In Progress (1)')).toBeInTheDocument()
    expect(screen.getByText('Done (1)')).toBeInTheDocument()
  })

  it('shows confidence warnings for low-confidence items', async () => {
    render(<TrackerPage />)
    
    await waitFor(() => {
      expect(screen.getByText('⚠')).toBeInTheDocument()
      expect(screen.getByText('Low confidence')).toBeInTheDocument()
    })
  })

  it('displays due dates when present', async () => {
    render(<TrackerPage />)
    
    await waitFor(() => {
      expect(screen.getByText('1/15/2024')).toBeInTheDocument()
    })
  })

  it('filters items by status when tab is clicked', async () => {
    render(<TrackerPage />)
    
    // Wait for initial load
    await waitFor(() => {
      expect(screen.getByText('Complete the project proposal')).toBeInTheDocument()
    })
    
    // Click "Done" tab
    fireEvent.click(screen.getByText('Done (1)'))
    
    await waitFor(() => {
      // Should only show completed item
      expect(screen.getByText('Deploy to production')).toBeInTheDocument()
      expect(screen.queryByText('Complete the project proposal')).not.toBeInTheDocument()
      expect(screen.queryByText('Review documentation')).not.toBeInTheDocument()
    })
  })

  it.skip('handles status change clicks', async () => {
    const user = userEvent.setup()
    vi.mocked(ClientActionItemOperations.updateStatus).mockResolvedValue({
      data: { ...mockActionItems[0], status: 'in_progress' },
      error: null
    })
    
    render(<TrackerPage />)
    
    await waitFor(() => {
      expect(screen.getByText('Complete the project proposal')).toBeInTheDocument()
    })
    
    // Find the status dropdown trigger button that contains "Not Started"
    const statusTrigger = screen.getAllByRole('button').find(button => 
      button.textContent?.includes('Not Started')
    )
    expect(statusTrigger).toBeTruthy()
    
    // Click to open the dropdown
    await user.click(statusTrigger!)
    
    // Wait for dropdown to open and click "In Progress" option
    await waitFor(async () => {
      const inProgressOption = screen.getByText('In Progress')
      await user.click(inProgressOption)
    })
    
    await waitFor(() => {
      expect(ClientActionItemOperations.updateStatus).toHaveBeenCalledWith('item-1', 'in_progress')
    })
  })

  it('handles editing description', async () => {
    vi.mocked(ClientActionItemOperations.update).mockResolvedValue({
      data: { ...mockActionItems[0], description: 'Updated description' },
      error: null
    })
    
    render(<TrackerPage />)
    
    await waitFor(() => {
      expect(screen.getByText('Complete the project proposal')).toBeInTheDocument()
    })
    
    // Click on description to edit
    const descriptionElement = screen.getByText('Complete the project proposal')
    fireEvent.click(descriptionElement)
    
    // Find the input field and change its value
    const input = screen.getByDisplayValue('Complete the project proposal')
    fireEvent.change(input, { target: { value: 'Updated description' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    
    await waitFor(() => {
      expect(ClientActionItemOperations.update).toHaveBeenCalledWith('item-1', {
        description: 'Updated description'
      })
    })
  })

  it('handles editing assignee', async () => {
    vi.mocked(ClientActionItemOperations.update).mockResolvedValue({
      data: { ...mockActionItems[0], assignee: 'Updated Assignee' },
      error: null
    })
    
    render(<TrackerPage />)
    
    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument()
    })
    
    // Click on assignee to edit
    const assigneeElements = screen.getAllByText('John Doe')
    fireEvent.click(assigneeElements[0]) // Click the first one in the first action item
    
    // Find the input field and change its value
    const input = screen.getByDisplayValue('John Doe')
    fireEvent.change(input, { target: { value: 'Updated Assignee' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    
    await waitFor(() => {
      expect(ClientActionItemOperations.update).toHaveBeenCalledWith('item-1', {
        assignee: 'Updated Assignee'
      })
    })
  })

  it('shows error state when meeting fails to load', async () => {
    vi.mocked(ClientMeetingOperations.getById).mockResolvedValue({
      data: null,
      error: 'Meeting not found'
    })
    
    render(<TrackerPage />)
    
    await waitFor(() => {
      expect(screen.getByText('Error Loading Action Items')).toBeInTheDocument()
      expect(screen.getByText('Failed to load meeting: Meeting not found')).toBeInTheDocument()
    })
  })

  it('shows all action items when no meeting ID provided', async () => {
    vi.mocked(useSearchParams).mockReturnValue(createMockSearchParams(null))
    
    render(<TrackerPage />)
    
    await waitFor(() => {
      expect(screen.getByText('All Action Items')).toBeInTheDocument()
    })
    
    await waitFor(() => {
      expect(screen.getByText('Complete the project proposal')).toBeInTheDocument()
    })
    
    expect(screen.getByText('1 of 3 tasks complete across all meetings')).toBeInTheDocument()
  })

  it('shows empty state when no action items exist', async () => {
    vi.mocked(ClientActionItemOperations.getByMeetingId).mockResolvedValue({
      data: [],
      error: null
    })
    
    render(<TrackerPage />)
    
    await waitFor(() => {
      expect(screen.getByText('No Action Items Yet')).toBeInTheDocument()
      expect(screen.getByText('Upload a meeting transcript to get started with action item tracking.')).toBeInTheDocument()
    })
  })

  it('shows filtered empty state when no items match filter', async () => {
    // Mock data with no "done" items
    const itemsWithNoDone = mockActionItems.filter(item => item.status !== 'done')
    vi.mocked(ClientActionItemOperations.getByMeetingId).mockResolvedValue({
      data: itemsWithNoDone,
      error: null
    })
    
    render(<TrackerPage />)
    
    await waitFor(() => {
      expect(screen.getByText('Complete the project proposal')).toBeInTheDocument()
    })
    
    // Click "Done" tab
    fireEvent.click(screen.getByText('Done (0)'))
    
    await waitFor(() => {
      expect(screen.getByText('No done items.')).toBeInTheDocument()
    })
  })
})