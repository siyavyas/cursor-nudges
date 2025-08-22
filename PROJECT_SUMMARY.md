# Project Summary

## Overview
AI Task Assistant with Live Nudges is a real-time coding assistant that allows users to guide AI output with contextual nudges while the AI is generating code. The AI doesn't know about "nudges" - it simply receives updated task requirements and continues or restarts accordingly.

## Key Features

### Implemented
- **Real-time AI streaming** from Ollama
- **Smart nudge classification** (restart vs continue)
- **Task management** with multiple coding tasks
- **Live feedback** for user actions
- **Independent nudge evaluation** - each nudge is processed separately
- **Clean, modern UI** with React and CSS

### Core Functionality
1. **Restart Nudges**: Fundamental changes that require starting over
   - Examples: "Prefer Java", "use TypeScript", "switch to Python"
   - Behavior: AI restarts with updated requirements

2. **Continue Nudges**: Additional guidance or enhancements
   - Examples: "add error handling", "include comments", "make it efficient"
   - Behavior: AI continues from where it was interrupted

## Technical Architecture

### Frontend (React + Vite)
- **App.jsx**: Main application with streaming logic
- **Sidebar.jsx**: Task management and nudge interface
- **Real-time updates** via Server-Sent Events

### Backend (Node.js + Express)
- **server.js**: Express server with SSE streaming
- **Ollama integration** for AI responses
- **Nudge processing** and prompt building

### Key Technologies
- **React 19** with hooks
- **Vite** for fast development
- **Express.js** for backend API
- **Server-Sent Events** for real-time streaming
- **Ollama** for AI model integration

## File Structure
```
ai-task-assistant/
├── src/                    # Frontend React app
│   ├── App.jsx            # Main component
│   ├── Sidebar.jsx        # Task & nudge interface
│   ├── App.css            # Main styles
│   └── main.jsx           # Entry point
├── server/                 # Backend Node.js server
│   ├── server.js          # Express server
│   └── package.json       # Server dependencies
├── public/                 # Static assets
├── README.md              # Project documentation
├── DEPLOYMENT.md          # Deployment guide
├── LICENSE                # MIT license
└── package.json           # Project configuration
```

## Nudge Classification Logic

### Restart Keywords
```javascript
const isRestart = 
  lowerHint.includes('prefer') ||
  lowerHint.includes('instead of') ||
  lowerHint.includes('use ') ||
  lowerHint.includes('switch to') ||
  lowerHint.includes('change to') ||
  lowerHint.includes('replace') ||
  lowerHint.includes('rewrite') ||
  lowerHint.includes('start over') ||
  (lowerHint.includes('in ') && languageKeywords.some(...));
```

### Continue Keywords
- Everything else is classified as continue
- Examples: "add", "include", "make sure", "ensure", etc.

## API Endpoints

### Backend Routes
- `GET /api/health` - Health check
- `POST /api/task` - Set current task
- `POST /api/nudge` - Send nudge to AI
- `GET /api/stream` - SSE stream for AI output
- `POST /api/stop` - Stop current stream
- `POST /api/reset` - Reset session state

## Development Commands

```bash
# Start development servers
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Lint code
npm run lint
```

## Testing Scenarios

### Working Test Cases
1. **"Prefer Java instead of Python"** → restart 
2. **"add a square root function"** → continue 
3. **"add comments explaining each line"** → continue 
4. **"use TypeScript"** → restart 
5. **"include error handling"** → continue 

### Expected Workflow
1. Start task: "Create a simple calculator"
2. AI begins generating in Python
3. Send restart nudge: "Prefer Java instead of Python"
   - AI restarts and generates Java code
4. Send continue nudge: "add a square root function"
   - AI continues and adds square root functionality
5. Send continue nudge: "add comments explaining each line"
   - AI continues and adds detailed comments

## Future Enhancements

### Potential Improvements
- [ ] User authentication
- [ ] Multiple AI model support
- [ ] Code syntax highlighting
- [ ] File upload/download
- [ ] Collaborative editing
- [ ] Custom nudge templates
- [ ] Performance optimizations
- [ ] Mobile responsiveness

### Technical Debt
- [ ] Add TypeScript for better type safety
- [ ] Implement proper error handling
- [ ] Add unit tests
- [ ] Add integration tests
- [ ] Implement rate limiting
- [ ] Add logging and monitoring

## Deployment Options

1. **Local Development**: `npm run dev`
2. **Vercel + Railway**: Frontend on Vercel, backend on Railway
3. **Docker**: Complete containerized deployment
4. **Self-hosted**: Traditional server deployment

## Security Considerations

- CORS configuration for production
- Rate limiting on API endpoints
- Environment variable management
- HTTPS in production
- Input validation and sanitization

---

Last Updated: August 2025