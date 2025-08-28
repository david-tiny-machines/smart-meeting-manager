'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ChevronDown } from "lucide-react"
import { ActionItem, Meeting, ActionItemStatus } from '@/lib/schemas'
import { ClientActionItemOperations, ClientMeetingOperations } from '@/lib/client-db'

// Status color mapping
const statusColors = {
  not_started: 'bg-muted text-muted-foreground border-border',
  in_progress: 'bg-primary text-primary-foreground border-primary',
  done: 'bg-primary/80 text-primary-foreground border-primary/80'
}

// Status display labels
const statusLabels = {
  not_started: 'Not Started',
  in_progress: 'In Progress',
  done: 'Done'
}


type FilterTab = 'all' | ActionItemStatus

function TrackerPageContent() {
  const searchParams = useSearchParams()
  const meetingId = searchParams.get('meeting')

  const [meeting, setMeeting] = useState<Meeting | null>(null)
  const [actionItems, setActionItems] = useState<ActionItem[]>([])
  const [filteredItems, setFilteredItems] = useState<ActionItem[]>([])
  const [activeFilter, setActiveFilter] = useState<FilterTab>('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editingItem, setEditingItem] = useState<string | null>(null)
  const [editingField, setEditingField] = useState<'description' | 'assignee' | null>(null)

  // Load meeting and action items
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true)

        if (meetingId) {
          // Load specific meeting and its action items
          const meetingResult = await ClientMeetingOperations.getById(meetingId)
          if (meetingResult.error) {
            setError(`Failed to load meeting: ${meetingResult.error}`)
            return
          }
          setMeeting(meetingResult.data)

          // Load action items for this meeting
          const itemsResult = await ClientActionItemOperations.getByMeetingId(meetingId)
          if (itemsResult.error) {
            setError(`Failed to load action items: ${itemsResult.error}`)
            return
          }
          
          setActionItems(itemsResult.data || [])
        } else {
          // Load all action items from all meetings
          const itemsResult = await ClientActionItemOperations.getAll()
          if (itemsResult.error) {
            setError(`Failed to load action items: ${itemsResult.error}`)
            return
          }
          
          setActionItems(itemsResult.data || [])
          // No specific meeting when showing all items
          setMeeting(null)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error occurred')
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [meetingId])

  // Filter items when actionItems or activeFilter changes
  useEffect(() => {
    if (activeFilter === 'all') {
      setFilteredItems(actionItems)
    } else {
      setFilteredItems(actionItems.filter(item => item.status === activeFilter))
    }
  }, [actionItems, activeFilter])

  // Handle status change
  const handleStatusChange = async (itemId: string, newStatus: ActionItemStatus) => {
    try {
      const result = await ClientActionItemOperations.updateStatus(itemId, newStatus)
      if (result.error) {
        console.error('Failed to update status:', result.error)
        return
      }

      // Update local state
      setActionItems(prev => 
        prev.map(item => 
          item.id === itemId ? { ...item, status: newStatus } : item
        )
      )
    } catch (err) {
      console.error('Error updating status:', err)
    }
  }

  // Handle inline editing
  const handleEdit = async (itemId: string, field: 'description' | 'assignee', value: string) => {
    if (!value.trim()) return

    try {
      const updates = { [field]: value.trim() }
      const result = await ClientActionItemOperations.update(itemId, updates)
      
      if (result.error) {
        console.error('Failed to update item:', result.error)
        return
      }

      // Update local state
      setActionItems(prev => 
        prev.map(item => 
          item.id === itemId ? { ...item, [field]: value.trim() } : item
        )
      )
    } catch (err) {
      console.error('Error updating item:', err)
    }
  }

  // Get completion stats
  const completionStats = {
    total: actionItems.length,
    completed: actionItems.filter(item => item.status === 'done').length,
    inProgress: actionItems.filter(item => item.status === 'in_progress').length,
    notStarted: actionItems.filter(item => item.status === 'not_started').length
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading action items...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b">
          <div className="container mx-auto px-4 py-6">
            <div className="flex justify-between items-center">
              <h1 className="text-2xl font-bold">Smart Meeting Manager</h1>
              <nav className="flex gap-4">
                <Button variant="ghost" asChild>
                  <Link href="/">Upload</Link>
                </Button>
                <Button variant="ghost" asChild>
                  <Link href="/agenda">Agenda</Link>
                </Button>
              </nav>
            </div>
          </div>
        </header>
        
        <main className="container mx-auto px-4 py-12">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-destructive mb-4">Error Loading Action Items</h2>
            <p className="text-muted-foreground mb-6">{error}</p>
            <Button asChild>
              <Link href="/">Return to Upload</Link>
            </Button>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b">
        <div className="container mx-auto px-4 py-6">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold">Smart Meeting Manager</h1>
            <nav className="flex gap-4">
              <Button variant="ghost" asChild>
                <Link href="/">Upload</Link>
              </Button>
              <Button variant="outline" disabled>
                Tracker
              </Button>
              <Button variant="ghost" asChild>
                <Link href="/agenda">Agenda</Link>
              </Button>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold tracking-tight mb-2">
            {meeting?.title || 'All Action Items'}
          </h2>
          <p className="text-muted-foreground">
            {meetingId 
              ? `${completionStats.completed} of ${completionStats.total} tasks complete`
              : `${completionStats.completed} of ${completionStats.total} tasks complete across all meetings`
            }
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 mb-8 border-b">
          <button
            onClick={() => setActiveFilter('all')}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeFilter === 'all'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            All ({completionStats.total})
          </button>
          <button
            onClick={() => setActiveFilter('not_started')}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeFilter === 'not_started'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Not Started ({completionStats.notStarted})
          </button>
          <button
            onClick={() => setActiveFilter('in_progress')}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeFilter === 'in_progress'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            In Progress ({completionStats.inProgress})
          </button>
          <button
            onClick={() => setActiveFilter('done')}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeFilter === 'done'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Done ({completionStats.completed})
          </button>
        </div>

        {/* Action Items List */}
        <div className="space-y-4">
          {filteredItems.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <p className="text-muted-foreground mb-4">
                  {activeFilter === 'all' 
                    ? (meetingId ? 'No action items found for this meeting.' : 'No action items found.')
                    : `No ${statusLabels[activeFilter as ActionItemStatus].toLowerCase()} items.`
                  }
                </p>
                <Button asChild variant="outline">
                  <Link href="/">Upload New Meeting</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            filteredItems.map((item) => (
              <Card key={item.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4">
                    {/* Status Button */}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          className={`
                            inline-flex items-center justify-between px-3 py-1 rounded-full text-xs font-medium border
                            w-[120px] hover:opacity-80 transition-opacity cursor-pointer
                            ${statusColors[item.status]}
                          `}
                          style={{ minHeight: '28px' }}
                        >
                          <span>{statusLabels[item.status]}</span>
                          <ChevronDown className="h-3 w-3 flex-shrink-0" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start" className="w-[120px]">
                        <DropdownMenuItem
                          onClick={() => handleStatusChange(item.id!, 'not_started')}
                          className={item.status === 'not_started' ? 'bg-accent' : ''}
                        >
                          Not Started
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleStatusChange(item.id!, 'in_progress')}
                          className={item.status === 'in_progress' ? 'bg-accent' : ''}
                        >
                          In Progress
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleStatusChange(item.id!, 'done')}
                          className={item.status === 'done' ? 'bg-accent' : ''}
                        >
                          Done
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>

                    <div className="flex-1 space-y-3">
                      {/* Description */}
                      <div>
                        {editingItem === item.id && editingField === 'description' ? (
                          <Input
                            defaultValue={item.description}
                            autoFocus
                            onBlur={(e) => {
                              handleEdit(item.id!, 'description', e.target.value)
                              setEditingItem(null)
                              setEditingField(null)
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                handleEdit(item.id!, 'description', e.currentTarget.value)
                                setEditingItem(null)
                                setEditingField(null)
                              }
                              if (e.key === 'Escape') {
                                setEditingItem(null)
                                setEditingField(null)
                              }
                            }}
                            className="text-base"
                          />
                        ) : (
                          <p
                            className="text-base cursor-pointer hover:bg-muted/50 p-2 rounded -ml-2"
                            onClick={() => {
                              setEditingItem(item.id!)
                              setEditingField('description')
                            }}
                          >
                            {item.description}
                          </p>
                        )}
                      </div>

                      {/* Assignee and Confidence */}
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <span>Assigned to:</span>
                          {editingItem === item.id && editingField === 'assignee' ? (
                            <Input
                              defaultValue={item.assignee}
                              autoFocus
                              onBlur={(e) => {
                                handleEdit(item.id!, 'assignee', e.target.value)
                                setEditingItem(null)
                                setEditingField(null)
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  handleEdit(item.id!, 'assignee', e.currentTarget.value)
                                  setEditingItem(null)
                                  setEditingField(null)
                                }
                                if (e.key === 'Escape') {
                                  setEditingItem(null)
                                  setEditingField(null)
                                }
                              }}
                              className="h-6 text-sm w-32"
                            />
                          ) : (
                            <span
                              className="font-medium cursor-pointer hover:bg-muted/50 px-2 py-1 rounded"
                              onClick={() => {
                                setEditingItem(item.id!)
                                setEditingField('assignee')
                              }}
                            >
                              {item.assignee}
                            </span>
                          )}
                        </div>

                        {item.due_date && (
                          <div className="flex items-center gap-1">
                            <span>Due:</span>
                            <span>{new Date(item.due_date).toLocaleDateString()}</span>
                          </div>
                        )}

                        {/* Confidence Warning */}
                        {item.confidence_score < 0.7 && (
                          <div className="flex items-center gap-1 text-amber-600">
                            <span>⚠</span>
                            <span>Low confidence</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Empty State for No Items */}
        {actionItems.length === 0 && (
          <div className="text-center py-12">
            <h3 className="text-lg font-semibold mb-2">
              {meetingId ? 'No Action Items Yet' : 'No Action Items Found'}
            </h3>
            <p className="text-muted-foreground mb-6">
              {meetingId 
                ? 'Upload a meeting transcript to get started with action item tracking.'
                : 'Upload a meeting transcript to create your first action items.'
              }
            </p>
            <Button asChild>
              <Link href="/">Upload Meeting Transcript</Link>
            </Button>
          </div>
        )}
      </main>
    </div>
  )
}

export default function TrackerPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading tracker...</p>
        </div>
      </div>
    }>
      <TrackerPageContent />
    </Suspense>
  )
}