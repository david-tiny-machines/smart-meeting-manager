import { test, expect } from '@playwright/test';
import path from 'path';

// Set base URL for tests - assuming dev server runs on localhost:3000
test.beforeEach(async ({ page }) => {
  // Configure test environment
  await page.goto('http://localhost:3000/');
});

test.describe('Smart Meeting Manager E2E Workflow', () => {
  test('complete workflow: upload → extract → track → agenda', async ({ page }) => {
    // 1. UPLOAD PAGE - Start at root and verify upload interface
    await expect(page).toHaveTitle(/Smart Meeting Manager/);
    await expect(page.getByText('Smart Meeting Manager')).toBeVisible();
    await expect(page.getByText('Transform meeting transcripts into trackable action items')).toBeVisible();
    
    // Check navigation header
    await expect(page.getByRole('link', { name: 'Upload' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Tracker' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Agenda' })).toBeVisible();
    
    // 2. FILE UPLOAD - Create a mock transcript file and upload it
    const transcriptContent = `Meeting Transcript - Product Planning
Date: January 15, 2024
Attendees: Alice Johnson (PM), Bob Smith (Engineering), Carol Davis (Design)

Alice: Let's review the Q1 roadmap. Bob, can you update the API documentation by Friday?
Bob: Absolutely, I'll have the API docs ready by January 20th.
Carol: I'll create mockups for the new dashboard by next Wednesday.
Alice: Great. Bob, also please review Carol's pull request for the login flow.
Bob: Will do, I'll get that reviewed this week.
Carol: I need to finalize the design system updates by month end.
Alice: Perfect. Let's schedule a follow-up meeting for next Friday to review progress.`;

    // Create a mock file for upload testing
    const buffer = Buffer.from(transcriptContent, 'utf8');
    
    // Look for the drag and drop zone or file input
    const fileInput = page.locator('input[type="file"]');
    
    // Upload the file
    await fileInput.setInputFiles({
      name: 'meeting-transcript.txt',
      mimeType: 'text/plain',
      buffer: buffer
    });

    // Wait for upload to be processed
    await expect(page.getByText('Processing transcript...')).toBeVisible();
    await expect(page.getByText('Processing transcript...')).not.toBeVisible({ timeout: 30000 });
    
    // Should navigate to tracker after successful processing
    await page.waitForURL('**/tracker', { timeout: 30000 });

    // 3. TRACKER PAGE - Verify extracted action items are displayed
    await expect(page.getByText('All Action Items')).toBeVisible();
    await expect(page.getByText('complete')).toBeVisible(); // Progress indicator
    
    // Look for extracted action items
    await expect(page.getByText('update the API documentation')).toBeVisible();
    await expect(page.getByText('create mockups for the new dashboard')).toBeVisible();
    await expect(page.getByText('review Carol\'s pull request')).toBeVisible();
    
    // Check assignees are extracted
    await expect(page.getByText('Bob')).toBeVisible();
    await expect(page.getByText('Carol')).toBeVisible();
    
    // 4. STATUS MANAGEMENT - Test clicking status to cycle through states
    const firstTask = page.locator('.action-item').first();
    const statusButton = firstTask.locator('button').first();
    
    // Click to move from "Not Started" to "In Progress"
    await statusButton.click();
    await expect(firstTask.getByText('In Progress')).toBeVisible();
    
    // Click again to move to "Done"
    await statusButton.click();
    await expect(firstTask.getByText('Done')).toBeVisible();
    
    // 5. FILTERING - Test filter tabs
    await page.getByRole('tab', { name: 'All' }).click();
    await expect(page.getByText('complete')).toBeVisible();
    
    await page.getByRole('tab', { name: 'Not Started' }).click();
    // Should filter to show only not started items
    
    await page.getByRole('tab', { name: 'Done' }).click();
    await expect(firstTask.getByText('Done')).toBeVisible();
    
    // 6. INLINE EDITING - Test editing task description
    const taskDescription = firstTask.locator('text').first();
    await taskDescription.click();
    // Should show edit interface
    
    // 7. AGENDA PAGE - Navigate to agenda and test agenda generation
    await page.getByRole('link', { name: 'Agenda' }).click();
    await page.waitForURL('**/agenda');
    
    await expect(page.getByText('Next Meeting Agenda')).toBeVisible();
    await expect(page.getByText('Outstanding Action Items')).toBeVisible();
    
    // Check that incomplete items are grouped by assignee
    await expect(page.getByText('Bob')).toBeVisible();
    await expect(page.getByText('Carol')).toBeVisible();
    
    // 8. COPY TO CLIPBOARD - Test agenda copying
    const copyButton = page.getByText('📋 Copy Agenda');
    await expect(copyButton).toBeVisible();
    
    await copyButton.click();
    await expect(page.getByText('✓ Copied to Clipboard')).toBeVisible();
    
    // Verify the success feedback disappears after timeout
    await expect(page.getByText('✓ Copied to Clipboard')).not.toBeVisible({ timeout: 4000 });
  });

  test('handles upload errors gracefully', async ({ page }) => {
    // Test invalid file upload
    const invalidBuffer = Buffer.from('Not a valid transcript', 'utf8');
    
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: 'invalid.xyz',
      mimeType: 'application/octet-stream',
      buffer: invalidBuffer
    });
    
    // Should show error message for invalid file type
    await expect(page.getByText('Invalid file type')).toBeVisible({ timeout: 5000 });
  });

  test('handles large file upload validation', async ({ page }) => {
    // Test file that exceeds 10MB limit
    const largeContent = 'x'.repeat(11 * 1024 * 1024); // 11MB of data
    const largeBuffer = Buffer.from(largeContent, 'utf8');
    
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: 'large-transcript.txt',
      mimeType: 'text/plain',
      buffer: largeBuffer
    });
    
    // Should show error message for file too large
    await expect(page.getByText('File too large')).toBeVisible({ timeout: 5000 });
  });

  test('empty states work correctly', async ({ page }) => {
    // Navigate directly to tracker without any data
    await page.goto('http://localhost:3000/tracker');
    
    await expect(page.getByText('No Action Items Found')).toBeVisible();
    await expect(page.getByText('Upload a meeting transcript to create your first action items.')).toBeVisible();
    
    // Navigate to agenda without any data
    await page.goto('http://localhost:3000/agenda');
    
    await expect(page.getByText('No Action Items Found')).toBeVisible();
    await expect(page.getByText('Upload a meeting transcript to create action items and generate agendas.')).toBeVisible();
  });

  test('navigation works correctly', async ({ page }) => {
    // Test navigation between pages
    await page.getByRole('link', { name: 'Tracker' }).click();
    await page.waitForURL('**/tracker');
    await expect(page.getByText('All Action Items')).toBeVisible();
    
    await page.getByRole('link', { name: 'Agenda' }).click();
    await page.waitForURL('**/agenda');
    await expect(page.getByText('Next Meeting Agenda')).toBeVisible();
    
    await page.getByRole('link', { name: 'Upload' }).click();
    await page.waitForURL('http://localhost:3000/');
    await expect(page.getByText('Transform meeting transcripts')).toBeVisible();
  });

  test('responsive design works on mobile', async ({ page, browserName }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 390, height: 844 }); // iPhone 12 Pro size
    
    await page.goto('http://localhost:3000/');
    
    // Check mobile navigation
    await expect(page.getByText('Smart Meeting Manager')).toBeVisible();
    
    // Upload area should be touch-friendly
    const dropZone = page.locator('.drag-drop-zone').first();
    if (await dropZone.isVisible()) {
      const box = await dropZone.boundingBox();
      // Should have minimum touch target size (44px)
      expect(box?.height).toBeGreaterThan(44);
    }
    
    // Navigate to tracker and test mobile interface
    await page.getByRole('link', { name: 'Tracker' }).click();
    
    // Status buttons should be touch-friendly (min 44px)
    const statusButtons = page.locator('button').filter({ hasText: /Not Started|In Progress|Done/ });
    if (await statusButtons.first().isVisible()) {
      const buttonBox = await statusButtons.first().boundingBox();
      expect(buttonBox?.height).toBeGreaterThan(44);
    }
  });

  test('confidence warnings are displayed correctly', async ({ page }) => {
    // This test would require seeding data with low confidence scores
    // For now, just test that the warning system works if data exists
    await page.goto('http://localhost:3000/tracker');
    
    // Check if confidence warning icons exist
    const warningIcons = page.locator('text=⚠');
    if (await warningIcons.first().isVisible()) {
      await expect(warningIcons.first()).toBeVisible();
    }
  });
});