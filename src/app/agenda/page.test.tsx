import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { useSearchParams } from 'next/navigation'
import AgendaPage from './page'
import { ClientActionItemOperations, ClientMeetingOperations } from '@/lib/client-db'
import { ActionItem } from '@/lib/schemas'

// Mock Next.js navigation
vi.mock('next/navigation', () => ({
  useSearchParams: vi.fn()
}))

// Mock client database operations
vi.mock('@/lib/client-db', () => ({
  ClientActionItemOperations: {
    getByMeetingId: vi.fn(),
    getAll: vi.fn()
  },
  ClientMeetingOperations: {
    getById: vi.fn()
  }
}))

// Mock clipboard API
Object.assign(navigator, {
  clipboard: {
    writeText: vi.fn()
  }
})

const mockSearchParams = vi.mocked(useSearchParams)
const mockActionItemOps = vi.mocked(ClientActionItemOperations)
const mockMeetingOps = vi.mocked(ClientMeetingOperations)

const mockIncompleteItems: ActionItem[] = [
  {
    id: 'item-1',
    meeting_id: 'meeting-1',
    description: 'Complete API documentation',
    assignee: 'Alice',
    status: 'not_started',
    confidence_score: 0.9,
    due_date: '2024-01-20',
    created_at: '2024-01-15T10:00:00Z',
    updated_at: '2024-01-15T10:00:00Z'
  },
  {
    id: 'item-2',
    meeting_id: 'meeting-1',
    description: 'Review pull request',
    assignee: 'Bob',
    status: 'in_progress',
    confidence_score: 0.8,
    due_date: null,
    created_at: '2024-01-15T10:00:00Z',
    updated_at: '2024-01-15T10:00:00Z'
  },
  {
    id: 'item-4',
    meeting_id: 'meeting-1',
    description: 'Update database schema',
    assignee: 'Bob',
    status: 'not_started',
    confidence_score: 0.6, // Low confidence
    due_date: '2024-01-25',
    created_at: '2024-01-15T10:00:00Z',
    updated_at: '2024-01-15T10:00:00Z'
  }
]

const mockCompletedItems: ActionItem[] = [
  {
    id: 'item-3',
    meeting_id: 'meeting-1',
    description: 'Deploy to staging',
    assignee: 'Alice',
    status: 'done',
    confidence_score: 0.95,
    due_date: null,
    created_at: '2024-01-15T10:00:00Z',
    updated_at: '2024-01-15T10:00:00Z'
  }
]

describe('AgendaPage', () => {
  const createMockSearchParams = (meetingId: string | null = null) => ({
    get: vi.fn().mockReturnValue(meetingId),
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
  }) as ReturnType<typeof useSearchParams>

  beforeEach(() => {
    vi.clearAllMocks()
    // Default: no meeting ID in params
    mockSearchParams.mockReturnValue(createMockSearchParams(null))
  })

  describe('Loading States', () => {
    it('shows loading state while fetching data', async () => {
      mockActionItemOps.getAll.mockImplementation(() => 
        new Promise(resolve => setTimeout(() => resolve({ data: [], error: null }), 100))
      )

      render(<AgendaPage />)
      
      expect(screen.getByText('Loading agenda...')).toBeInTheDocument()
      
      await waitFor(() => {
        expect(screen.queryByText('Loading agenda...')).not.toBeInTheDocument()
      }, { timeout: 200 })
    })

    it('shows error state when data loading fails', async () => {
      mockActionItemOps.getAll.mockResolvedValue({
        data: null,
        error: 'Database connection failed'
      })

      render(<AgendaPage />)

      await waitFor(() => {
        expect(screen.getByText('Error Loading Agenda')).toBeInTheDocument()
        expect(screen.getByText('Failed to load action items: Database connection failed')).toBeInTheDocument()
      })
    })
  })

  describe('Incomplete Action Items View', () => {
    beforeEach(() => {
      mockActionItemOps.getAll.mockResolvedValue({
        data: mockIncompleteItems,
        error: null
      })
    })

    it('displays action items when incomplete items exist', async () => {
      render(<AgendaPage />)

      await waitFor(() => {
        expect(screen.getByText('Next Meeting Agenda')).toBeInTheDocument()
        expect(screen.getByText('Follow-up agenda based on all incomplete action items')).toBeInTheDocument()
        expect(screen.getByText('Outstanding Action Items: 3')).toBeInTheDocument()
      })
    })

    it('shows copy to clipboard button', async () => {
      render(<AgendaPage />)

      await waitFor(() => {
        expect(screen.getByText('📋 Copy Agenda')).toBeInTheDocument()
      })
    })
  })

  describe('All Items Complete State', () => {
    beforeEach(() => {
      mockActionItemOps.getAll.mockResolvedValue({
        data: mockCompletedItems,
        error: null
      })
    })

    it('shows completion celebration when all items are done', async () => {
      render(<AgendaPage />)

      await waitFor(() => {
        expect(screen.getByText('🎉 All Action Items Complete!')).toBeInTheDocument()
        expect(screen.getByText('Great work! All action items from the previous meeting have been completed.')).toBeInTheDocument()
      })

      // Should show suggested agenda items
      expect(screen.getByText('• Review completed tasks and outcomes')).toBeInTheDocument()
      expect(screen.getByText('• Discuss next steps and new initiatives')).toBeInTheDocument()
      expect(screen.getByText('• Plan upcoming milestones')).toBeInTheDocument()
    })
  })

  describe('Copy to Clipboard Functionality', () => {
    beforeEach(() => {
      mockActionItemOps.getAll.mockResolvedValue({
        data: mockIncompleteItems,
        error: null
      })
    })

    it('copies agenda text to clipboard when button clicked', async () => {
      const mockWriteText = vi.fn().mockResolvedValue(undefined)
      navigator.clipboard.writeText = mockWriteText

      render(<AgendaPage />)

      // Wait for the incomplete items to be displayed
      await waitFor(() => {
        expect(screen.getByText('Outstanding Action Items: 3')).toBeInTheDocument()
      })

      // Now click the copy button
      const copyButton = screen.getByText('📋 Copy Agenda')
      fireEvent.click(copyButton)

      await waitFor(() => {
        expect(mockWriteText).toHaveBeenCalled()
      })

      const calledWith = mockWriteText.mock.calls[0][0]
      expect(calledWith).toContain('## Follow-up Meeting Agenda')
      expect(calledWith).toContain('### Outstanding Action Items')
      expect(calledWith).toContain('**Alice:**')
      expect(calledWith).toContain('**Bob:**')
    })

    it('shows success feedback after successful copy', async () => {
      const mockWriteText = vi.fn().mockResolvedValue(undefined)
      navigator.clipboard.writeText = mockWriteText

      render(<AgendaPage />)

      // Wait for the incomplete items to be displayed
      await waitFor(() => {
        expect(screen.getByText('Outstanding Action Items: 3')).toBeInTheDocument()
      })

      const copyButton = screen.getByText('📋 Copy Agenda')
      fireEvent.click(copyButton)

      await waitFor(() => {
        expect(screen.getByText('✓ Copied to Clipboard')).toBeInTheDocument()
      })
    })

    it('generates different agenda text when all items are complete', async () => {
      // Mock all completed items
      mockActionItemOps.getAll.mockResolvedValue({
        data: mockCompletedItems,
        error: null
      })

      const mockWriteText = vi.fn().mockResolvedValue(undefined)
      navigator.clipboard.writeText = mockWriteText

      render(<AgendaPage />)

      await waitFor(() => {
        const copyButton = screen.getByText('📋 Copy Agenda')
        fireEvent.click(copyButton)
      })

      expect(mockWriteText).toHaveBeenCalledWith(
        expect.stringContaining('🎉 **Great news!** All action items from the previous meeting have been completed.')
      )
      expect(mockWriteText).toHaveBeenCalledWith(
        expect.stringContaining('- Review completed tasks and outcomes')
      )
    })
  })

  describe('Empty States', () => {
    it('shows empty state when no action items exist', async () => {
      mockActionItemOps.getAll.mockResolvedValue({
        data: [],
        error: null
      })

      render(<AgendaPage />)

      await waitFor(() => {
        expect(screen.getByText('No Action Items Found')).toBeInTheDocument()
        expect(screen.getByText('Upload a meeting transcript to create action items and generate agendas.')).toBeInTheDocument()
      })
    })
  })

  describe('Navigation', () => {
    beforeEach(() => {
      mockActionItemOps.getAll.mockResolvedValue({
        data: mockIncompleteItems,
        error: null
      })
    })

    it('shows correct navigation with active agenda state', async () => {
      render(<AgendaPage />)

      await waitFor(() => {
        const uploadLink = screen.getByRole('link', { name: 'Upload' })
        const trackerLink = screen.getByRole('link', { name: 'Tracker' })
        const agendaButton = screen.getByRole('button', { name: 'Agenda' })

        expect(uploadLink).toHaveAttribute('href', '/')
        expect(trackerLink).toHaveAttribute('href', '/tracker')
        expect(agendaButton).toBeDisabled()
      })
    })
  })

  describe('Error Handling', () => {
    it('handles meeting loading error gracefully', async () => {
      mockSearchParams.mockReturnValue(createMockSearchParams('meeting-1'))
      
      mockMeetingOps.getById.mockResolvedValue({
        data: null,
        error: 'Meeting not found'
      })

      render(<AgendaPage />)

      await waitFor(() => {
        expect(screen.getByText('Error Loading Agenda')).toBeInTheDocument()
        expect(screen.getByText('Failed to load meeting: Meeting not found')).toBeInTheDocument()
      })
    })

    it('handles clipboard write failure gracefully', async () => {
      mockActionItemOps.getAll.mockResolvedValue({
        data: mockIncompleteItems,
        error: null
      })

      const mockWriteText = vi.fn().mockRejectedValue(new Error('Clipboard access denied'))
      navigator.clipboard.writeText = mockWriteText
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

      render(<AgendaPage />)

      await waitFor(() => {
        const copyButton = screen.getByText('📋 Copy Agenda')
        fireEvent.click(copyButton)
      })

      await waitFor(() => {
        expect(consoleSpy).toHaveBeenCalledWith('Failed to copy agenda:', expect.any(Error))
      })

      consoleSpy.mockRestore()
    })
  })
})