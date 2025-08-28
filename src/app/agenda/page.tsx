'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ActionItem, Meeting } from '@/lib/schemas'
import { ClientActionItemOperations, ClientMeetingOperations } from '@/lib/client-db'

interface AgendaSection {
  assignee: string
  items: ActionItem[]
}

function AgendaPageContent() {
  const searchParams = useSearchParams()
  const meetingId = searchParams.get('meeting')

  const [meeting, setMeeting] = useState<Meeting | null>(null)
  const [incompleteItems, setIncompleteItems] = useState<ActionItem[]>([])
  const [agendaSections, setAgendaSections] = useState<AgendaSection[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [copySuccess, setCopySuccess] = useState(false)

  // Load incomplete action items
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true)

        if (meetingId) {
          // Load specific meeting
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
          
          // Filter to incomplete items only
          const incomplete = (itemsResult.data || []).filter(item => item.status !== 'done')
          setIncompleteItems(incomplete)
        } else {
          // Load all incomplete action items from all meetings
          const itemsResult = await ClientActionItemOperations.getAll()
          if (itemsResult.error) {
            setError(`Failed to load action items: ${itemsResult.error}`)
            return
          }
          
          // Filter to incomplete items only
          const incomplete = (itemsResult.data || []).filter(item => item.status !== 'done')
          setIncompleteItems(incomplete)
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

  // Group items by assignee when incomplete items change
  useEffect(() => {
    const grouped = incompleteItems.reduce((acc, item) => {
      const existingSection = acc.find(section => section.assignee === item.assignee)
      if (existingSection) {
        existingSection.items.push(item)
      } else {
        acc.push({ assignee: item.assignee, items: [item] })
      }
      return acc
    }, [] as AgendaSection[])

    // Sort sections by assignee name and items by status priority (in_progress first, then not_started)
    grouped.forEach(section => {
      section.items.sort((a, b) => {
        if (a.status === 'in_progress' && b.status === 'not_started') return -1
        if (a.status === 'not_started' && b.status === 'in_progress') return 1
        return 0
      })
    })

    grouped.sort((a, b) => a.assignee.localeCompare(b.assignee))
    setAgendaSections(grouped)
  }, [incompleteItems])

  // Generate agenda text for copying
  const generateAgendaText = () => {
    const today = new Date().toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    })
    
    let agendaText = `## Follow-up Meeting Agenda\n`
    agendaText += `**Generated on ${today}**\n\n`
    
    if (meeting) {
      agendaText += `**Previous Meeting:** ${meeting.title}\n`
      agendaText += `**Meeting Date:** ${meeting.date ? new Date(meeting.date).toLocaleDateString() : 'Unknown'}\n\n`
    }
    
    if (agendaSections.length === 0) {
      agendaText += `🎉 **Great news!** All action items from the previous meeting have been completed.\n\n`
      agendaText += `**Agenda Items:**\n`
      agendaText += `- Review completed tasks and outcomes\n`
      agendaText += `- Discuss next steps and new initiatives\n`
      agendaText += `- Plan upcoming milestones\n`
    } else {
      agendaText += `### Outstanding Action Items\n\n`
      
      agendaSections.forEach(section => {
        agendaText += `**${section.assignee}:**\n`
        section.items.forEach(item => {
          const statusBadge = item.status === 'in_progress' ? '🔄' : '⏳'
          const dueDateText = item.due_date ? ` (Due: ${new Date(item.due_date).toLocaleDateString()})` : ''
          agendaText += `- ${statusBadge} ${item.description}${dueDateText}\n`
        })
        agendaText += `\n`
      })
    }

    return agendaText
  }

  // Copy agenda to clipboard
  const handleCopyAgenda = async () => {
    try {
      const agendaText = generateAgendaText()
      await navigator.clipboard.writeText(agendaText)
      setCopySuccess(true)
      setTimeout(() => setCopySuccess(false), 3000) // Reset after 3 seconds
    } catch (err) {
      console.error('Failed to copy agenda:', err)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading agenda...</p>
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
                  <Link href="/tracker">Tracker</Link>
                </Button>
              </nav>
            </div>
          </div>
        </header>
        
        <main className="container mx-auto px-4 py-12">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-destructive mb-4">Error Loading Agenda</h2>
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
              <Button variant="ghost" asChild>
                <Link href="/tracker">Tracker</Link>
              </Button>
              <Button variant="outline" disabled>
                Agenda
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
            Next Meeting Agenda
          </h2>
          <p className="text-muted-foreground">
            {meeting?.title 
              ? `Follow-up agenda for "${meeting.title}"`
              : 'Follow-up agenda based on all incomplete action items'
            }
          </p>
        </div>

        {/* Copy Button */}
        <div className="mb-6 flex justify-end">
          <Button 
            onClick={handleCopyAgenda}
            className={copySuccess ? "bg-green-600 hover:bg-green-700" : ""}
          >
            {copySuccess ? (
              <>
                ✓ Copied to Clipboard
              </>
            ) : (
              <>
                📋 Copy Agenda
              </>
            )}
          </Button>
        </div>

        {/* Agenda Content */}
        {agendaSections.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-center text-green-600">
                🎉 All Action Items Complete!
              </CardTitle>
            </CardHeader>
            <CardContent className="text-center py-8">
              <p className="text-muted-foreground mb-6">
                Great work! All action items from the previous meeting have been completed.
              </p>
              <div className="space-y-4 text-left max-w-md mx-auto">
                <h3 className="font-semibold">Suggested agenda items:</h3>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li>• Review completed tasks and outcomes</li>
                  <li>• Discuss next steps and new initiatives</li>
                  <li>• Plan upcoming milestones</li>
                  <li>• Celebrate team achievements</li>
                </ul>
              </div>
              <div className="mt-8 space-x-4">
                <Button asChild variant="outline">
                  <Link href="/tracker">View Tracker</Link>
                </Button>
                <Button asChild>
                  <Link href="/">Upload New Meeting</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {/* Summary */}
            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold mb-2">
                  Outstanding Action Items: {incompleteItems.length}
                </h3>
                <p className="text-muted-foreground text-sm">
                  {incompleteItems.filter(item => item.status === 'in_progress').length} in progress, {' '}
                  {incompleteItems.filter(item => item.status === 'not_started').length} not started
                </p>
              </CardContent>
            </Card>

            {/* Action Items by Assignee */}
            {agendaSections.map((section) => (
              <Card key={section.assignee}>
                <CardHeader>
                  <CardTitle className="text-lg">
                    {section.assignee}
                    <span className="text-sm font-normal text-muted-foreground ml-2">
                      ({section.items.length} item{section.items.length !== 1 ? 's' : ''})
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {section.items.map((item) => (
                      <div key={item.id} className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                        {/* Status Icon */}
                        <div className="mt-0.5">
                          {item.status === 'in_progress' ? (
                            <span className="text-blue-600">🔄</span>
                          ) : (
                            <span className="text-gray-500">⏳</span>
                          )}
                        </div>
                        
                        {/* Item Details */}
                        <div className="flex-1">
                          <p className="text-sm font-medium">{item.description}</p>
                          <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                            <span className={`px-2 py-1 rounded-full ${
                              item.status === 'in_progress' 
                                ? 'bg-blue-100 text-blue-700' 
                                : 'bg-gray-100 text-gray-700'
                            }`}>
                              {item.status === 'in_progress' ? 'In Progress' : 'Not Started'}
                            </span>
                            {item.due_date && (
                              <span>Due: {new Date(item.due_date).toLocaleDateString()}</span>
                            )}
                            {item.confidence_score < 0.7 && (
                              <span className="text-amber-600">⚠ Low confidence</span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* No Items Empty State */}
        {incompleteItems.length === 0 && agendaSections.length === 0 && !meeting && (
          <div className="text-center py-12">
            <h3 className="text-lg font-semibold mb-2">No Action Items Found</h3>
            <p className="text-muted-foreground mb-6">
              Upload a meeting transcript to create action items and generate agendas.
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

export default function AgendaPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading agenda...</p>
        </div>
      </div>
    }>
      <AgendaPageContent />
    </Suspense>
  )
}