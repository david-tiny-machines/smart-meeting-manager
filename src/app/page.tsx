'use client'

import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useDropzone } from 'react-dropzone'
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { FileUploadSchema } from '@/lib/schemas'
import { extractTranscript } from '@/lib/ai-service'

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const selectedFile = acceptedFiles[0]
    
    if (!selectedFile) return

    // Validate file using Zod schema
    try {
      FileUploadSchema.parse({
        name: selectedFile.name,
        size: selectedFile.size,
        type: selectedFile.type
      })
      
      setFile(selectedFile)
      setError(null)
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message)
      } else {
        setError('Invalid file format. Please upload a .txt, .pdf, or .docx file under 10MB.')
      }
      setFile(null)
    }
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/plain': ['.txt'],
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx']
    },
    maxSize: 10 * 1024 * 1024, // 10MB
    multiple: false
  })

  const handleProcessTranscript = async () => {
    if (!file) return

    setIsProcessing(true)
    setError(null)

    try {
      // Read file content
      const fileContent = await file.text()
      
      // Extract meeting title from filename or content
      const meetingTitle = file.name.replace(/\.[^/.]+$/, "") || "Untitled Meeting"
      
      // Process transcript with AI
      const result = await extractTranscript({ transcript: fileContent, meetingTitle })
      
      // Navigate to tracker with the meeting ID
      router.push(`/tracker?meeting=${result.meeting.id}`)
      
    } catch (err) {
      console.error('Processing error:', err)
      setError(err instanceof Error ? err.message : 'Failed to process transcript. Please try again.')
    } finally {
      setIsProcessing(false)
    }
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
                <a href="/tracker">Tracker</a>
              </Button>
              <Button variant="ghost" asChild>
                <a href="/agenda">Agenda</a>
              </Button>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-12 max-w-4xl">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold tracking-tight mb-4">
            Transform Meeting Transcripts into Action Items
          </h2>
          <p className="text-lg text-muted-foreground">
            Upload your meeting transcript and let AI extract trackable action items with automatic next meeting agenda generation.
          </p>
        </div>

        {/* Upload Interface */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Upload Meeting Transcript</CardTitle>
            <CardDescription>
              Support for .txt, .pdf, and .docx files up to 10MB
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div
              {...getRootProps()}
              className={`
                border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors
                ${isDragActive 
                  ? 'border-primary bg-primary/5' 
                  : 'border-muted-foreground/25 hover:border-primary/50 hover:bg-primary/5'
                }
              `}
            >
              <input {...getInputProps()} />
              <div className="space-y-4">
                {file ? (
                  <>
                    <div className="text-4xl">📄</div>
                    <div>
                      <p className="text-lg font-medium">{file.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                    <Button
                      onClick={(e) => {
                        e.stopPropagation()
                        setFile(null)
                        setError(null)
                      }}
                      variant="outline"
                      size="sm"
                    >
                      Remove File
                    </Button>
                  </>
                ) : (
                  <>
                    <div className="text-4xl">📁</div>
                    <div>
                      <p className="text-lg font-medium">
                        {isDragActive
                          ? 'Drop your transcript here'
                          : 'Drag & drop your transcript here'
                        }
                      </p>
                      <p className="text-sm text-muted-foreground">
                        or click to browse files
                      </p>
                    </div>
                  </>
                )}
              </div>
            </div>

            {error && (
              <div className="mt-4 p-3 bg-destructive/10 border border-destructive/20 rounded-md">
                <p className="text-sm text-destructive">{error}</p>
              </div>
            )}

            {file && !error && (
              <div className="mt-6 flex justify-center">
                <Button
                  onClick={handleProcessTranscript}
                  disabled={isProcessing}
                  size="lg"
                  className="px-8"
                >
                  {isProcessing ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2"></div>
                      Processing Transcript...
                    </>
                  ) : (
                    'Extract Action Items'
                  )}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Features Overview */}
        <div className="grid md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                🤖 AI Processing
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Advanced AI extracts action items, assigns responsibilities, and identifies due dates from your meeting transcripts.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                📋 Action Tracking
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Manage action items with status updates, inline editing, and confidence indicators for AI-extracted content.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                📅 Next Meeting
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Automatically generate next meeting agendas from incomplete tasks with one-click copy functionality.
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}