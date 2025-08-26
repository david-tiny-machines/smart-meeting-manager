# Supabase Database Setup for Smart Meeting Manager

This directory contains the database schema and migration files for the Smart Meeting Manager application.

## Database Schema

The application uses two main tables:

### `meetings`
Stores meeting information and transcripts.

- `id` (uuid, primary key) - Unique meeting identifier
- `title` (text, not null) - Meeting title/subject
- `date` (timestamptz, default now()) - Meeting date and time
- `transcript` (text, not null) - Full meeting transcript content
- `created_at` (timestamptz, default now()) - Record creation timestamp

### `action_items`
Stores action items extracted from meeting transcripts.

- `id` (uuid, primary key) - Unique action item identifier
- `meeting_id` (uuid, foreign key) - References meetings.id with CASCADE delete
- `description` (text, not null) - Action item description
- `assignee` (text, not null) - Person assigned to the action item
- `due_date` (date, nullable) - Optional due date for the action item
- `status` (text, default 'not_started') - Current status (not_started, in_progress, done)
- `confidence_score` (real, default 1.0) - AI extraction confidence (0.0-1.0)
- `created_at` (timestamptz, default now()) - Record creation timestamp
- `updated_at` (timestamptz, default now()) - Last update timestamp with auto-trigger

## Applying the Migration

### Option 1: Using Supabase CLI (Recommended)
```bash
# Install Supabase CLI if not already installed
npm install -g supabase

# Initialize Supabase in your project
supabase init

# Link to your Supabase project
supabase link --project-ref YOUR_PROJECT_REF

# Apply the migration
supabase db push
```

### Option 2: Manual Application
1. Open your Supabase Dashboard
2. Navigate to the SQL Editor
3. Copy the contents of `001_initial_schema.sql`
4. Execute the SQL script

### Option 3: Using psql (for local development)
```bash
psql -h localhost -p 54322 -U postgres -d postgres -f supabase/migrations/001_initial_schema.sql
```

## Environment Variables

Add these to your `.env.local` file:

```bash
# Get these from your Supabase project settings
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

## Type Safety

The application includes:

- **TypeScript types** generated from the database schema (`src/lib/supabase/types.ts`)
- **Zod validation schemas** for runtime type checking (`src/lib/schemas.ts`)
- **Database operations** with type safety and error handling (`src/lib/db-operations.ts`)

## Indexes and Performance

The schema includes performance optimizations:

- Index on `action_items.meeting_id` for fast meeting-related queries
- Index on `action_items.status` for efficient filtering
- Automatic `updated_at` timestamp trigger for change tracking

## Security Considerations

- All operations use Row Level Security (RLS) when properly configured
- UUIDs prevent ID enumeration attacks
- Foreign key constraints maintain referential integrity
- Proper column constraints prevent invalid data

## Local Development

For local development with Supabase local instance:

```bash
# Start local Supabase
supabase start

# Apply migrations
supabase db push

# Generate TypeScript types
supabase gen types typescript --local > src/lib/supabase/types.ts
```

## Production Deployment

1. Apply the migration to your production Supabase instance
2. Verify all tables and indexes are created
3. Test database operations with your application
4. Monitor performance and adjust indexes if needed

## Troubleshooting

### Common Issues

1. **Permission Denied**: Ensure you have proper database permissions
2. **Table Already Exists**: The migration includes `IF NOT EXISTS` checks
3. **Type Mismatches**: Regenerate TypeScript types after schema changes

### Generating Fresh Types

```bash
# Generate types from your Supabase instance
npx supabase gen types typescript --project-id YOUR_PROJECT_ID --schema public > src/lib/supabase/types.ts
```