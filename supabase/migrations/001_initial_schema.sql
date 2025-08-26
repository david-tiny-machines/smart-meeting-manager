-- Smart Meeting Manager Database Schema
-- Created: 2025-08-26
-- Description: Initial database schema for Smart Meeting Manager with meetings and action items

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create meetings table
CREATE TABLE meetings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  date timestamptz NOT NULL DEFAULT now(),
  transcript text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Create action_items table
CREATE TABLE action_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id uuid REFERENCES meetings(id) ON DELETE CASCADE,
  description text NOT NULL,
  assignee text NOT NULL,
  due_date date,
  status text NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'done')),
  confidence_score real NOT NULL DEFAULT 1.0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Create index on meeting_id for faster queries
CREATE INDEX idx_action_items_meeting_id ON action_items(meeting_id);

-- Create index on status for filtering
CREATE INDEX idx_action_items_status ON action_items(status);

-- Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to automatically update updated_at on action_items
CREATE TRIGGER update_action_items_updated_at 
    BEFORE UPDATE ON action_items 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Add comments for documentation
COMMENT ON TABLE meetings IS 'Stores meeting information and transcripts for Smart Meeting Manager';
COMMENT ON TABLE action_items IS 'Stores action items extracted from meeting transcripts with status tracking';
COMMENT ON COLUMN action_items.confidence_score IS 'AI confidence score (0.0-1.0) for action item extraction accuracy';
COMMENT ON COLUMN action_items.status IS 'Current status: not_started, in_progress, or done';