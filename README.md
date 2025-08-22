# AI Task Assistant with Live Nudges

A real-time AI coding assistant that allows you to guide the AI's output with live nudges while it's generating code. The AI doesn't know about "nudges" - it simply receives updated task requirements and continues or restarts accordingly.

## Features

- **Live AI Code Generation**: Real-time streaming from Ollama
- **Interactive Nudges**: Guide the AI mid-generation with contextual hints
- **Smart Nudge Classification**: Automatically determines if nudges require restart or continuation
- **Task Management**: Organize and manage multiple coding tasks
- **Real-time Feedback**: See immediate responses to your nudges

## How It Works

### Nudge Types

1. **Restart Nudges**: Fundamental changes that require starting over
   - Examples: "Prefer Java instead of Python", "use TypeScript", "switch to Python"
   - Result: AI restarts with updated requirements

2. **Continue Nudges**: Additional guidance or enhancements
   - Examples: "add a square root function", "include error handling", "add comments"
   - Result: AI continues from where it was interrupted with new guidance

### Example Workflow

1. **Start a task**: "Create a simple calculator"
2. **AI begins generating** in Python
3. **Send restart nudge**: "Prefer Java instead of Python"
   - AI restarts and generates Java code
4. **Send continue nudge**: "add a square root function"
   - AI continues and adds square root functionality
5. **Send continue nudge**: "add comments explaining each line"
   - AI continues and adds detailed comments

## Quick Start

### Prerequisites

- Node.js (v16 or higher)
- Ollama installed and running locally
- Phi3 model downloaded: `ollama pull phi3`

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd cursor-nudges
   ```

2. **Install dependencies**
   ```bash
   npm install
   cd server && npm install
   ```

3. **Start the development servers**
   ```bash
   npm run dev
   ```

4. **Open the application**
   - Frontend: http://localhost:5173
   - Backend: http://localhost:3001

## Project Structure

```
cursor-nudges/
├── src/                    # Frontend React application
│   ├── App.jsx            # Main application component
│   ├── Sidebar.jsx        # Task list and nudge interface
│   └── ...
├── server/                 # Backend Node.js server
│   └── server.js          # Express server with SSE streaming
├── public/                 # Static assets
└── package.json           # Project configuration
```

## Configuration

### Ollama Model

The application uses the `phi3` model by default. You can change this in `server/server.js`:

```javascript
model: "phi3",  // Change to your preferred model
```

### Available Models

- `phi3` (recommended - fast and efficient)
- `llama3.2`
- `codellama`
- Any other Ollama model

## Usage

### Creating Tasks

1. Add new tasks in the left sidebar
2. Click on a task to select it
3. Click "Run" to start AI generation

### Sending Nudges

1. **Wait for AI to start generating**
2. **Type your nudge** in the "Context Nudge" field
3. **Click "Send Nudge"** or press Enter
4. **Watch the AI respond** in real-time

### Nudge Examples

| Nudge Type | Examples | Behavior |
|------------|----------|----------|
| **Restart** | "Prefer Java", "use TypeScript", "switch to Python" | AI restarts with new requirements |
| **Continue** | "add error handling", "include comments", "make it efficient" | AI continues with additional guidance |

## Customization

### Adding New Nudge Keywords

Edit `src/Sidebar.jsx` to add new restart or continue keywords:

```javascript
// Restart keywords - fundamental changes
const isRestart = 
  lowerHint.includes('prefer') ||
  lowerHint.includes('instead of') ||
  // Add your keywords here
  lowerHint.includes('your-keyword');
```

### Styling

The application uses CSS modules. Customize styles in:
- `src/App.css` - Main application styles
- `src/index.css` - Global styles

## Troubleshooting

### Common Issues

1. **"Backend not responding"**
   - Ensure Ollama is running: `ollama serve`
   - Check if the model is downloaded: `ollama list`

2. **"Stream already running"**
   - Click "Stop" and try again
   - Refresh the page if issues persist

3. **Slow responses**
   - Try a smaller model like `phi3`
   - Check your system resources

### Debug Mode

Enable console logging by opening browser dev tools. The application logs:
- Nudge classifications
- Server responses
- Stream events

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Make your changes
4. Test thoroughly
5. Submit a pull request


## Acknowledgments

- Built with React and Vite
- Powered by Ollama
- Uses Server-Sent Events for real-time streaming

---