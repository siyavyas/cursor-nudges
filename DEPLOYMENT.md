# 🚀 Local Deployment Guide

This guide covers setting up and running the AI Task Assistant locally.

## Prerequisites

- **Node.js** (v16 or higher)
- **Ollama** installed and running locally
- **Phi3 model** downloaded: `ollama pull phi3`

## Quick Start

### 1. Clone and Install
```bash
# Clone the repository
git clone <your-repo-url>
cd ai-task-assistant

# Install frontend dependencies
npm install

# Install backend dependencies
cd server && npm install
```

### 2. Start the Application
```bash
# From the root directory
npm run dev
```

This will start both the frontend and backend servers concurrently.

### 3. Access the Application
- **Frontend**: http://localhost:5173
- **Backend**: http://localhost:3001

## Manual Server Start (Alternative)

If you prefer to start servers separately:

### Frontend Only
```bash
npm run dev:client
```

### Backend Only
```bash
npm run dev:server
```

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

## Environment Setup

### Ollama Configuration
1. **Install Ollama**: Follow instructions at https://ollama.ai
2. **Download Phi3 model**:
   ```bash
   ollama pull phi3
   ```
3. **Start Ollama service**:
   ```bash
   ollama serve
   ```

### Port Configuration
- **Frontend**: 5173 (Vite default)
- **Backend**: 3001 (Express server)
- **Ollama**: 11434 (default)

## Troubleshooting

### Common Issues

1. **"Backend not responding"**
   - Ensure Ollama is running: `ollama serve`
   - Check if the model is downloaded: `ollama list`
   - Verify backend is running on port 3001

2. **"Stream already running"**
   - Click "Stop" and try again
   - Refresh the page if issues persist
   - Check console for error messages

3. **"Port already in use"**
   - Kill existing processes: `pkill -f "node server/server.js"`
   - Use different ports by modifying server configuration

4. **Slow responses**
   - Try a smaller model like `phi3`
   - Check your system resources
   - Ensure Ollama has enough memory

### Debug Mode

Enable console logging by opening browser dev tools. The application logs:
- Nudge classifications
- Server responses
- Stream events
- Error messages

### Health Checks

- **Frontend**: http://localhost:5173
- **Backend**: http://localhost:3001/api/health
- **Ollama**: http://localhost:11434/api/tags

## File Structure

```
ai-task-assistant/
├── src/                    # Frontend React app
│   ├── App.jsx            # Main component
│   ├── Sidebar.jsx        # Task & nudge interface
│   └── ...
├── server/                 # Backend Node.js server
│   └── server.js          # Express server
├── public/                 # Static assets
└── package.json           # Project configuration
```

## Next Steps

Once the application is running locally:

1. **Test the nudge system** with different scenarios
2. **Try various tasks** from the predefined list
3. **Experiment with different nudge types** (restart vs continue)
4. **Check the console logs** for debugging information

---

**Happy coding with AI! 🚀**
