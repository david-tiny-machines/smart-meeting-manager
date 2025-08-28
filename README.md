# Smart Meeting Manager

A modern web application that transforms meeting transcripts into trackable action items and generates follow-up meeting agendas. Built with Next.js 15, React 19, TypeScript, and Claude AI integration.

## ✨ Features

- **📄 Document Upload**: Support for TXT, PDF, and DOCX files (up to 10MB)
- **🤖 AI-Powered Extraction**: Claude AI extracts action items, assignees, and due dates
- **📊 Action Tracking**: Status management with visual progress indicators
- **✏️ Inline Editing**: Edit descriptions and assignees directly
- **📅 Agenda Generation**: Automatically creates follow-up meeting agendas
- **📋 Copy to Clipboard**: Easy sharing of generated agendas
- **🌙 Dark Theme**: Professional green-highlighted dark theme
- **📱 Responsive Design**: Works on desktop and mobile devices

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Claude API key (optional, for AI features)

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd smart-meeting-manager-demo

# Install dependencies
npm install

# Set up environment variables (optional)
cp .env.example .env.local
# Add your ANTHROPIC_API_KEY to .env.local

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

## 🏗️ Architecture

### Tech Stack

- **Frontend**: Next.js 15, React 19, TypeScript
- **Styling**: Tailwind CSS 4.0, shadcn/ui components
- **AI Integration**: Anthropic Claude API
- **State Management**: React hooks, Zustand (for complex state)
- **Database**: Supabase (with demo mode fallback)
- **Testing**: Vitest, React Testing Library, Playwright
- **Deployment**: Vercel-ready

### Project Structure

```
src/
├── app/                    # Next.js app router pages
│   ├── page.tsx           # Upload interface (home)
│   ├── tracker/           # Action item tracker
│   ├── agenda/            # Meeting agenda generator
│   └── api/               # API routes
├── components/            # React components
│   └── ui/                # shadcn/ui components
├── lib/                   # Utilities and services
│   ├── ai-service.ts      # Claude AI integration
│   ├── client-db.ts       # Database operations
│   └── schemas.ts         # TypeScript/Zod schemas
├── hooks/                 # Custom React hooks
└── stores/                # Zustand state stores
```

## 🎯 Usage

### 1. Upload Meeting Transcript

- Navigate to the home page
- Drag and drop or select a transcript file (TXT, PDF, DOCX)
- Wait for AI processing to complete

### 2. Track Action Items

- Review extracted action items on the Tracker page
- Click status dropdowns to update progress:
  - **Not Started** (gray)
  - **In Progress** (green)
  - **Done** (green with opacity)
- Edit descriptions and assignees inline
- Filter by status using the tab navigation

### 3. Generate Meeting Agendas

- Visit the Agenda page to see generated follow-up agendas
- Outstanding items are grouped by assignee
- Copy the agenda to clipboard for easy sharing
- Completed items show celebration message

## 🧪 Testing

```bash
# Run unit tests
npm run test

# Run unit tests in watch mode
npm run test:run

# Run E2E tests
npx playwright test

# Run all validation (type-check, lint, tests)
npm run validate
```

### Test Coverage

- **75 passing tests** across 5 test suites
- **AI service integration** (25 tests)
- **Schema validation** (20 tests)
- **Database operations** (6 tests)
- **UI components** (24 tests)

## 🚀 Deployment

### Production Build

```bash
npm run build
npm start
```

### Environment Variables

For production deployment with full AI features:

```bash
ANTHROPIC_API_KEY=your_claude_api_key
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_key
```

### Deployment Platforms

- **Vercel**: Optimized for Next.js deployment
- **Netlify**: Static site generation support
- **Railway/Render**: Full-stack deployment options

## 🎨 Design System

### Theme

- **Colors**: Dark theme with green highlights
- **Typography**: Clean, modern font stack
- **Components**: shadcn/ui component library
- **Spacing**: Consistent 4px grid system
- **Animations**: Subtle transitions and loading states

### Accessibility

- **WCAG 2.1 AA** compliant color contrasts
- **Keyboard navigation** support
- **Screen reader** friendly markup
- **Focus management** for interactive elements

## 🔧 Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run type-check` - TypeScript validation
- `npm run test` - Run tests in watch mode
- `npm run test:run` - Run all tests once

### Code Quality

- **TypeScript**: Strict mode enabled
- **ESLint**: Zero warnings policy
- **Prettier**: Consistent code formatting
- **Husky**: Pre-commit hooks (if configured)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes
4. Run tests (`npm run validate`)
5. Commit your changes (`git commit -m 'Add amazing feature'`)
6. Push to the branch (`git push origin feature/amazing-feature`)
7. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Anthropic Claude** for AI-powered transcript processing
- **shadcn/ui** for beautiful, accessible components
- **Vercel** for Next.js framework and deployment platform
- **Supabase** for backend-as-a-service infrastructure

## 📞 Support

For questions, issues, or contributions:

- Open an issue on GitHub
- Check the [documentation](docs/)
- Review the [planning documents](planning/)

---

Built with ❤️ using the [Tiny Machines Vibe Stack](https://github.com/tinymachines/vibe-stack)