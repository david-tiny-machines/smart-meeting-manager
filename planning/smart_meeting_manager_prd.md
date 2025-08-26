# Smart Meeting Manager

## Overview
- **What**: AI-powered tool that transforms raw meeting transcripts into trackable action items with automatic next meeting agenda generation
- **Why**: Eliminates lost commitments, unclear ownership, and wasted prep time by providing structured follow-through on meeting discussions
- **Type**: MVP/Prototype
- **Source**: PRD: docs/examples/smart_meeting_manager_prd.md
- **Success Criteria**: Users can upload transcripts, get accurate AI-extracted action items, track completion status, and generate next meeting agendas

## Requirements Summary (from PRD)
- **Original PRD**: [docs/examples/smart_meeting_manager_prd.md]
- **Key Features**: 
  - Single-file transcript upload (txt/docx/pdf up to 10MB)
  - AI extraction using Claude API to identify action items and assignees
  - Action tracker dashboard with status management (Not Started/In Progress/Done)
  - Auto-generated next meeting agenda from incomplete tasks
- **Acceptance Criteria**: 
  - Upload → AI processing → structured action items display
  - Inline editing of descriptions and assignees
  - Status filtering and progress tracking
  - Confidence scoring with warning indicators
  - Copy-to-clipboard agenda generation

## Application Structure (Replaces Existing Demo)
- **Primary Application**: Smart Meeting Manager replaces the existing demo dashboard and components
- **Entry Point**: Upload interface becomes the main landing page (`app/(protected)/page.tsx`)
- **Navigation Flow**: Upload → Tracker → Agenda (replaces existing "Dashboard", "State Demo" nav items)
- **Three Core Pages**:
  1. **Upload** (`/`) - File upload and AI processing (replaces dashboard)
  2. **Tracker** (`/tracker`) - Action items management (new route)
  3. **Agenda** (`/agenda`) - Next meeting agenda generation (new route)
- **Remove Existing**: Delete or replace demo pages like state-demo, existing dashboard content

## Phase Structure

### Phase 1: Foundation & Data Architecture
- [x] **Setup Supabase database schema**: Create Meeting and ActionItem tables with TypeScript types ✅
  **Implemented:**
  - Updated `src/lib/supabase/types.ts` with complete Meeting and ActionItem table definitions
  - Created SQL migration file `supabase/migrations/001_initial_schema.sql` with full schema
  - Built comprehensive Zod validation schemas in `src/lib/schemas.ts` for runtime type checking
  - Implemented database operations layer `src/lib/db-operations.ts` with error handling and validation
  - Added proper indexes for performance (meeting_id, status)
  - Included auto-updating timestamp trigger for action_items.updated_at
  - Created comprehensive test suite with 26 passing tests
  
  **Files Created:**
  - `supabase/migrations/001_initial_schema.sql` - Database schema migration
  - `src/lib/schemas.ts` - Zod validation schemas and TypeScript types
  - `src/lib/db-operations.ts` - Database operations with error handling
  - `src/lib/__tests__/schemas.test.ts` - Validation schema tests
  - `src/lib/__tests__/db-operations.test.ts` - Database operation tests
  - `supabase/README.md` - Database setup documentation
  
  **Dependencies Added:** 
  - zod@4.1.3 for runtime validation
  
  **Database Schema Features:**
  - Meeting table: id, title, date, transcript, created_at
  - ActionItem table: id, meeting_id, description, assignee, due_date, status, confidence_score, created_at, updated_at
  - Foreign key relationship with CASCADE delete
  - Status constraint: 'not_started' | 'in_progress' | 'done'
  - Confidence score range validation (0.0-1.0)
  - Performance indexes on meeting_id and status
- [x] **Configure Claude AI integration**: Setup server-side API route and Anthropic client (never expose API key to frontend) ✅
  **Implemented:**
  - Installed @anthropic-ai/sdk (v0.60.0) for Claude API integration
  - Created `/api/transcripts/extract` API route with secure server-side Claude API calls
  - Built structured AI prompt for extracting action items from meeting transcripts
  - Integrated with existing Supabase database schema to store meetings and action items
  - Added comprehensive error handling for API failures, validation errors, and network issues
  - Created client-side service layer `src/lib/ai-service.ts` with TypeScript interfaces
  - Added utility functions for transcript validation, meeting info extraction, and confidence score formatting
  - Created comprehensive test suite with 25 passing tests for all AI service functions
  
  **Files Created:**
  - `src/app/api/transcripts/extract/route.ts` - Server-side API route for AI processing
  - `src/lib/ai-service.ts` - Client-side service layer with TypeScript interfaces
  - `src/lib/__tests__/ai-service.test.ts` - Comprehensive test suite (25 tests)
  
  **Security Features:**
  - API key stored in server environment variables only (`ANTHROPIC_API_KEY`)
  - No direct client-to-Claude communication
  - Input validation and sanitization
  - Error response sanitization to prevent information leakage
  
  **AI Features:**
  - Uses Claude Sonnet 4 model (`claude-sonnet-4-20250514`) for high accuracy extraction
  - ✅ **End-to-end tested**: Successfully processed 4,216-character sample transcript
  - ✅ **Verified accuracy**: Extracted 8 high-quality action items with 80-90% confidence scores
  - ✅ **Date detection**: Successfully identified due dates from natural language
  - Structured prompts for consistent action item extraction
  - Confidence scoring for each extracted item (0.0-1.0)
  - Support for assignee detection and due date extraction
  - Graceful handling of ambiguous or unclear content
  
  **Integration Points:**
  - Works with existing Supabase database schema from Phase 1
  - Validates data using existing Zod schemas
  - Returns structured data compatible with frontend requirements
  - Handles both demo mode and production Supabase configurations
- [ ] **Create core data models**: Implement Zod schemas and TypeScript interfaces for validation

### Phase 2: Upload & Processing Pipeline (Replace Homepage)
- [ ] **Replace main page with upload interface**: Convert `app/(protected)/page.tsx` to Smart Meeting Manager upload screen, removing existing dashboard content
- [ ] **Build upload interface**: Large drag-and-drop zone with generous whitespace, minimal UI elements, prominent primary button, and subtle progress feedback following modern minimalist aesthetic
- [ ] **Implement file processing**: Extract text from txt/docx/pdf files and store in Supabase
- [ ] **AI extraction service**: Create Next.js API route that processes transcripts via Claude API and returns structured data
- [ ] **Display extracted items**: Clean card layout with simple color-coded status indicators (no busy badges), inline editing, and minimal toast notifications for confidence warnings

### Phase 3: Action Tracker Dashboard (New Protected Route)
- [ ] **Create action tracker page**: Add new route `app/(protected)/tracker/page.tsx` for the main action items dashboard
- [ ] **Build main tracker layout**: Single-column list with generous whitespace between cards, clean header with filter tabs and minimal "X of Y complete" summary text
- [ ] **Create task card components**: Each card shows task description (inline editable), assignee (inline editable), status toggle button, and confidence warning icon (⚠) if score < 0.7
- [ ] **Implement status management**: Clickable status button that cycles "Not Started" → "In Progress" → "Done" with color-coded states and auto-save on change
- [ ] **Add filtering tabs**: Clean horizontal tabs for "All" | "Not Started" | "In Progress" | "Done" at top, with simple count numbers (no badges), default to "All" view
- [ ] **Create responsive design**: Stack cards vertically on mobile, ensure 44px minimum touch targets for status buttons and edit fields

### Phase 4: Agenda Generation & Polish (New Protected Route)
- [ ] **Create agenda page**: Add new route `app/(protected)/agenda/page.tsx` for next meeting agenda generation
- [ ] **Build agenda generator**: Auto-format incomplete tasks grouped by assignee
- [ ] **Add copy-to-clipboard**: One-click agenda copying with success feedback
- [ ] **Implement edge case handling**: Empty states, processing errors, low confidence warnings
- [ ] **Update navigation**: Replace existing nav items with Smart Meeting Manager sections: "Upload" → "Tracker" → "Agenda" in main navigation
- [ ] **Testing and validation**: Unit tests with Vitest, E2E tests with Playwright, manual testing

## PRD Mapping
- **Original Document**: [docs/examples/smart_meeting_manager_prd.md]
- **Features Implemented**: 
  - [ ] Upload Screen (10MB file limit, txt/docx/pdf support) → Phase 2: Tasks 1-2
  - [ ] Action Tracker (status management, inline editing) → Phase 3: All tasks
  - [ ] Next Meeting Agenda (auto-generation from incomplete items) → Phase 4: Tasks 1-2
  - [ ] AI Integration (Claude API, confidence scoring) → Phase 2: Tasks 3-4
- **Success Metrics**: Extraction accuracy, task completion rates, agenda usage, user retention
- **User Personas**: Product Managers, Engineering Managers, CPOs needing meeting follow-through
- **Validation Plan**: Test full upload → extract → track → agenda workflow with real transcripts

## Technical Notes
- **Architecture**: Next.js 15 + React 19 + Tailwind CSS + Supabase + Claude AI
- **Key Dependencies**: 
  - react-dropzone for file uploads
  - Anthropic SDK for AI processing
  - Zustand for client state management
  - react-hook-form + Zod for validation
- **Existing Components**: Use Button, Card, Input, Label, Badge from shadcn/ui
- **AI Provider**: Anthropic Claude Sonnet 4 (claude-sonnet-4-20250514 model) ✅ **Verified working**
- **No Authentication**: MVP works without user accounts (anonymous usage)

## UI/UX Design Principles (from PRD)
- **Modern Minimalist Aesthetic**: Clean, uncluttered interface with generous whitespace
- **Minimal UI Elements**: Avoid overuse of badges, excessive dropdowns, and complex filters
- **Direct Manipulation**: Click-to-edit, drag-to-upload, single-click status changes
- **Progressive Disclosure**: Show only essential information initially
- **Simple Color Coding**: Neutral base with minimal accent colors, avoid busy badge collections
- **Clear Typography Hierarchy**: Simple, readable fonts with spacious layout
- **Mobile-First Design**: Touch-friendly targets (min 44px), thumb-optimized navigation
- **Subtle Feedback**: Gentle animations and micro-interactions for state changes
- **Inline Editing Preferred**: Avoid modal dialogs, use direct manipulation
- **Minimal Notifications**: Clean toast messages, avoid notification overload

## Implementation Guidelines
- **Component Strategy**: Leverage existing shadcn/ui components, customize for minimalist aesthetic
- **State Management**: Zustand for upload progress and action item state, no complex server state caching needed
- **Testing**: Focus on file upload flow, AI extraction accuracy, and status management UX
- **Mobile-First**: Ensure touch-friendly status updates and responsive layout
- **Error Handling**: Graceful fallbacks for AI processing failures and unsupported file types
- **Performance**: Optimize for large transcript processing and smooth status update interactions

## API Architecture (Server-Side AI Processing)
- **Security**: Claude API key stored in server environment variables only (`ANTHROPIC_API_KEY`)
- **API Routes**: 
  - `POST /api/transcripts/extract` - Accepts transcript text, returns action items JSON
  - Frontend → Next.js API route → Anthropic Claude API → Database → Frontend
- **Processing Flow**: Client uploads file → server extracts text → server calls Claude API → server stores results → client receives processed data
- **Never Expose**: API keys, raw Claude API responses, or direct client-to-Claude communication

## Database Schema (Supabase)
```sql
-- meetings table
create table meetings (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  date timestamptz not null default now(),
  transcript text not null,
  created_at timestamptz not null default now()
);

-- action_items table  
create table action_items (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid references meetings(id) on delete cascade,
  description text not null,
  assignee text not null,
  due_date date,
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'done')),
  confidence_score real not null default 1.0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

## AI Integration Details
- **Input**: Raw transcript text (extracted from uploaded files)
- **Processing**: Structured prompt to Claude API requesting JSON extraction
- **Output**: Array of action items with description, assignee, confidence score
- **Confidence Threshold**: Items < 0.7 show warning icon for user review
- **Error Handling**: Fallback to manual entry if AI extraction fails