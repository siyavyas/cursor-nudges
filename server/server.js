// server/server.js
import express from "express";
import cors from "cors";
import fetch from "node-fetch"; // v3 ESM

const app = express();
app.use(cors({
  origin: true,
  credentials: true
}));
app.use(express.json());

/**
 * In-memory "session"
 * - currentTask: { id, text }
 * - nudges: array of objects with type and content
 * - running: boolean
 * - controller: AbortController to cancel current stream
 */
let session = {
  currentTask: null,
  nudges: [], // Array of { type: 'restart'|'continue', content: string }
  running: false,
  controller: null, // AbortController to cancel current stream
};

// Health
app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

app.get("/api/debug", (req, res) => {
  res.json({ 
    currentTask: session.currentTask,
    nudges: session.nudges,
    running: session.running
  });
});

// Debug: Get current session state
app.get("/api/debug", (req, res) => {
  res.json({ 
    session, 
    currentTask: session.currentTask,
    nudges: session.nudges,
    running: session.running 
  });
});

// Set the current task (simulate selecting/starting a to-do)
app.post("/api/task", (req, res) => {
  // Set CORS headers manually
  res.setHeader("Access-Control-Allow-Origin", req.headers.origin || "*");
  res.setHeader("Access-Control-Allow-Credentials", "true");
  
  const { id, text } = req.body || {};
  if (!text) return res.status(400).json({ error: "Missing task text" });
  
  // Check if this is the same task (restart scenario)
  const isSameTask = session.currentTask && 
    session.currentTask.id === (id ?? Date.now()) && 
    session.currentTask.text === text;
  
  session.currentTask = { id: id ?? Date.now(), text };
  
  // Only clear nudges if this is a new task, not a restart
  if (!isSameTask) {
    session.nudges = [];
  }
  
  res.json({ ok: true, task: session.currentTask, isRestart: isSameTask });
});

// Add a nudge mid-task
app.post("/api/nudge", (req, res) => {
  const { hint, type = 'restart' } = req.body || {};
  if (!hint) return res.status(400).json({ error: "Missing nudge hint" });
  
  console.log("Nudge received:", hint, "Type:", type);
  
  // Add the new nudge
  session.nudges.push({ type, content: hint });
  
  console.log(`Current nudges:`, session.nudges.map(n => `${n.type}: ${n.content}`));
  
  // Forcefully stop any running stream
  if (session.running && session.controller) {
    console.log("Forcefully aborting current stream due to nudge...");
    session.controller.abort();
    session.running = false;
    session.controller = null;
  }
  
  // Signal that we need to reconnect to get the updated context
  res.json({ ok: true, nudges: session.nudges, restarting: true });
});

/**
 * Stream from Ollama with SSE.
 * We continuously fetch small chunks, and whenever a new nudge arrives,
 * we immediately include it in the ongoing prompt (by appending context).
 * 
 * NOTE: Simplest approach: we periodically "tick" the model with the
 * latest nudges and task context. This keeps the demo simple and robust.
 */
app.get("/api/stream", async (req, res) => {
  console.log("Stream request received");
  if (!session.currentTask) {
    console.log("No current task set");
    return res.status(400).json({ error: "No current task set" });
  }
  if (session.running) {
    console.log("Stream already running");
    return res.status(409).json({ error: "Stream already running" });
  }

  console.log("Setting up SSE headers");
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  const send = (event, data) => {
    console.log(`Sending event: ${event}`, data);
    res.write(`event: ${event}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  const close = (code = 200) => {
    console.log("Closing stream");
    try { res.end(); } catch {}
  };

  session.running = true;
  session.controller = new AbortController();

  // Build the base instruction (system-ish)
  const baseInstruction = `
You are an engineering assistant helping complete a task.
Provide clean, working, and complete code that compiles and runs correctly.
Include clear explanations when requested.
Always ensure your code is syntactically correct and complete.
`;

  // A helper to call Ollama in small "steps"
  async function callOllamaStep(prefix, isRestart = false) {
    console.log("Calling Ollama with task:", session.currentTask.text);
    
    // Show acknowledgment message for the latest nudge
    if (isRestart && session.nudges.length > 0) {
      const latestNudge = session.nudges[session.nudges.length - 1];
      const actionText = latestNudge.type === 'continue' ? 'continuing with additional guidance' : 'updating task and restarting';
      send("delta", { text: `\n\n💡 **Task update: ${latestNudge.content}**\n🔄 **${actionText}...**\n\n` });
      // Wait a moment for the user to see the message
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    // Build the complete prompt with all nudges
    let prompt;
    
    if (session.nudges.length > 0) {
      // Separate restart and continue nudges
      const restartNudges = session.nudges.filter(n => n.type === 'restart');
      const continueNudges = session.nudges.filter(n => n.type === 'continue');
      
      // Build the base task with restart nudges incorporated
      let updatedTask = session.currentTask.text;
      if (restartNudges.length > 0) {
        // Apply all restart nudges to modify the base task
        restartNudges.forEach(nudge => {
          updatedTask += ` ${nudge.content}`;
        });
      }
      
      // Build the main prompt
      prompt = `${baseInstruction}

TASK: ${updatedTask}`;

      // Add continue nudges as additional guidance
      if (continueNudges.length > 0) {
        prompt += `\n\nADDITIONAL GUIDANCE:`;
        continueNudges.forEach(nudge => {
          prompt += `\n- ${nudge.content}`;
        });
      }
      
      // Add appropriate instructions based on nudge types
      if (restartNudges.length > 0) {
        // If there are restart nudges, this is a complete restart
        prompt += `\n\n**CRITICAL INSTRUCTIONS:**
- This is a COMPLETE RESTART. Ignore any previous output.
- Start fresh with the updated task requirements above.
- Do not reference or continue from any previous work.
- Provide a complete solution based on the current requirements.`;
      } else {
        // If only continue nudges, continue with additional guidance
        prompt += `\n\nINSTRUCTIONS: Continue with the additional guidance provided above.`;
      }
    } else {
      // First time running - no nudges yet
      prompt = `${baseInstruction}

TASK: ${session.currentTask.text}

INSTRUCTIONS: Complete this task with clean, working code and clear explanations.`;
    }

    console.log("Full prompt being sent to Ollama:");
    console.log("---START OF PROMPT---");
    console.log(prompt);
    console.log("---END OF PROMPT---");
    console.log("Sending request to Ollama...");
    const response = await fetch("http://127.0.0.1:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "phi3",       // Using phi3 for faster response (smaller model)
        prompt,
        stream: true,
        system: "You are a coding assistant. Provide clean, working, and complete code that compiles and runs correctly. Include clear explanations when requested. Never mention 'nudges' or process commentary. Always ensure your code is syntactically correct and complete.",
        options: {
          temperature: 0.1,  // Lower temperature for more consistent output
          top_p: 0.9,
          repeat_penalty: 1.1,
          num_predict: 2048 // Limit response length for faster completion
        }
      }),
      signal: session.controller.signal,
    });

    console.log("Ollama response received, processing stream...");
    // Process Ollama's streaming response directly
    try {
      for await (const chunk of response.body) {
        const str = Buffer.from(chunk).toString("utf8");
        const lines = str.split("\n").filter(line => line.trim().length > 0);
        
        for (const line of lines) {
          try {
            const obj = JSON.parse(line);
            if (obj.response) {
              send("delta", { text: obj.response });
            }
            if (obj.done) {
              send("tick", { done: true });
              return;
            }
          } catch (e) {
            // Skip malformed JSON lines
            console.log("Skipping malformed line:", line);
          }
        }
      }
    } catch (e) {
      if (e.name === 'AbortError') {
        console.log("Stream aborted by client");
        return;
      }
      throw e;
    }
  }

  // Main execution loop with proper restart handling
  let attemptCount = 0;
  const maxAttempts = 3;
  
  while (attemptCount < maxAttempts) {
    try {
      console.log(`Attempt ${attemptCount + 1}/${maxAttempts}`);
      
      // Check if we were aborted during the loop
      if (session.controller?.signal.aborted) {
        console.log("Detected abort signal, restarting...");
        attemptCount++;
        if (attemptCount < maxAttempts) {
          await new Promise(resolve => setTimeout(resolve, 500));
          continue;
        }
        break;
      }
      
      // Call Ollama with current state
      await callOllamaStep("", attemptCount > 0);
      send("end", { ok: true });
      break; // Success, exit loop
      
    } catch (e) {
      if (e.name === 'AbortError') {
        console.log("Stream aborted, will restart...");
        attemptCount++;
        if (attemptCount < maxAttempts) {
          await new Promise(resolve => setTimeout(resolve, 500));
          continue;
        }
        console.log("Max restart attempts reached");
        break;
      } else {
        console.error("Non-abort error:", e);
        send("error", { message: e.message || "Stream error" });
        break;
      }
    }
  }
  
  // Cleanup
  session.running = false;
  session.controller = null;
  close();
});

// Stop current stream (optional)
app.post("/api/stop", (req, res) => {
  if (session.controller) {
    session.controller.abort();
  }
  session.running = false;
  session.controller = null;
  res.json({ ok: true });
});

// Reset session state (useful for debugging)
app.post("/api/reset", (req, res) => {
  session = {
    currentTask: null,
    nudges: [],
    running: false,
    controller: null,
  };
  res.json({ ok: true, message: "Session reset" });
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`Backend listening on http://localhost:${PORT}`);
});

