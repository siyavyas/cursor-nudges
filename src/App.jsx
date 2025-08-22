import { useEffect, useRef, useState } from "react";
import Sidebar from "./Sidebar";
import "./App.css";

export default function App() {
  const [todos, setTodos] = useState([
    { id: 1, text: "Refactor data pipeline" },
    { id: 2, text: "Write unit tests" },
    { id: 3, text: "Write a QuickSort algorithm" },
    { id: 4, text: "Create a REST API for user management" },
    { id: 5, text: "Create a simple calculator" },
  ]);
  const [currentId, setCurrentId] = useState(1);
  const [streaming, setStreaming] = useState(false);
  const [log, setLog] = useState(""); // agent output
  const [nudges, setNudges] = useState([]); // track nudges sent
  const [nudgeTimestamps, setNudgeTimestamps] = useState([]); // track when nudges were applied
  const esRef = useRef(null);

  const currentTask = todos.find(t => t.id === currentId);

  // Debug log state changes
  useEffect(() => {
    console.log("Log state changed, length:", log.length);
  }, [log]);



  async function startTask(isRestart = false) {
    if (!currentTask) return;
    console.log("Starting task:", currentTask, isRestart ? "(restart)" : "(new)");
    
    // Only reset state if this is a new task, not a restart
    if (!isRestart) {
      setLog("");
      setNudges([]); // reset nudges for new task
      setNudgeTimestamps([]); // reset timestamps
    }
    
    // Set the task (server will preserve nudges if it's the same task)
    try {
      const response = await fetch("http://localhost:3001/api/task", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(currentTask),
      });
      const result = await response.json();
      console.log("Task set response:", result);
    } catch (e) {
      console.error("Error setting task:", e);
      return;
    }

    // Open SSE stream
    if (esRef.current) {
      esRef.current.close();
      esRef.current = null;
    }
    console.log("Opening EventSource connection...");
    
    let es;
    try {
      es = new EventSource("http://localhost:3001/api/stream");
      esRef.current = es;
      setStreaming(true);
      console.log("EventSource created successfully");
    } catch (e) {
      console.error("Error creating EventSource:", e);
      return;
    }

    es.addEventListener("delta", (ev) => {
      console.log("Received delta event:", ev.data);
      try {
        const { text } = JSON.parse(ev.data);
        console.log("Parsed text:", text);
        
        // Update React state directly
        setLog((prev) => {
          const newLog = prev + text;
          console.log("Updated log, new length:", newLog.length);
          return newLog;
        });
        
      } catch (e) {
        console.error("Error parsing delta event:", e);
      }
    });

    es.addEventListener("tick", () => {
      console.log("Received tick event");
      // heartbeat for each step; no-op
    });

    es.addEventListener("end", () => {
      console.log("Received end event");
      setStreaming(false);
      es.close();
      esRef.current = null;
    });

    es.addEventListener("error", async (ev) => {
      console.error("EventSource error:", ev);
      console.error("EventSource readyState:", es.readyState);
      
      // If we get a 409 conflict, it means the server thinks a stream is already running
      // Let's reset the server state and retry once
      if (es.readyState === EventSource.CLOSED) {
        try {
          await fetch("http://localhost:3001/api/stop", { method: "POST" });
          console.log("Reset server state due to conflict");
          
          // Wait a moment and retry the connection
          setTimeout(() => {
            console.log("Retrying EventSource connection...");
            startTask(true);
          }, 1000);
          return;
        } catch (e) {
          console.error("Error resetting server state:", e);
        }
      }
      
      setStreaming(false);
      es.close();
      esRef.current = null;
    });

    es.addEventListener("message", (ev) => {
      console.log("Received message event:", ev.data);
    });

    es.onopen = () => {
      console.log("EventSource connection opened");
      console.log("EventSource readyState:", es.readyState);
    };
  }

  async function stopTask() {
    await fetch("http://localhost:3001/api/stop", { method: "POST" });
    if (esRef.current) {
      esRef.current.close();
      esRef.current = null;
    }
    setStreaming(false);
  }

  async function sendNudge(hint, type = 'restart') {
    console.log(`Sending nudge: "${hint}" (type: ${type})`);
    
    // Track the nudge
    const timestamp = Date.now();
    setNudges(prev => [...prev, hint]);
    setNudgeTimestamps(prev => [...prev, timestamp]);
    
    // Show immediate feedback that task update was sent
    const actionText = type === 'continue' ? 'continuing with additional guidance' : 'updating task and restarting';
    setLog(prev => prev + `\n💡 **Task update sent: ${hint}**\n🔄 ${actionText}...\n\n`);
    
    const response = await fetch("http://localhost:3001/api/nudge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hint, type }),
    });
    
    const result = await response.json();
    console.log("Nudge response:", result);
    
    // Always reconnect to get the updated context
    if (result.restarting) {
      console.log(`Server confirmed ${type} nudge is being applied, reconnecting...`);
      
      // Close current connection
      if (esRef.current) {
        esRef.current.close();
        esRef.current = null;
      }
      
      // Wait a moment for the server to process the nudge
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Reconnect to get the updated stream
      startTask(true);
    }
  }

  return (
    <div className="layout">
      {/* LEFT: Todos + controls */}
      <Sidebar
        todos={todos}
        setTodos={setTodos}
        currentId={currentId}
        setCurrentId={setCurrentId}
        onStart={startTask}
        onStop={stopTask}
        onNudge={sendNudge}
        streaming={streaming}
      />

      {/* CENTER: Agent output */}
      <div className="panel center">
        <div className="panelHeader">
          <div>
            <div className="title">🤖 Agent Output</div>
            {currentTask && <div className="subtitle">Task: {currentTask.text}</div>}
          </div>
          <div>
            {!streaming ? (
              <button className="btn primary" onClick={startTask} disabled={!currentTask}>
                ▶ Run
              </button>
            ) : (
              <button className="btn danger" onClick={stopTask}>■ Stop</button>
            )}
          </div>
        </div>
        <div className="outputArea">
          <pre className="outputText">{log || "Waiting for output…"}</pre>
        </div>
      </div>

      {/* RIGHT: Nudge History */}
      <div className="panel right">
        <div className="panelHeader">
          <div className="title">💡 Nudge History</div>
        </div>
        <div className="nudgeHistory">
          {nudges.length === 0 ? (
            <div className="noNudges">No nudges sent yet</div>
          ) : (
            <div className="nudgeList">
              {nudges.map((nudge, index) => {
                const timestamp = nudgeTimestamps[index];
                const timeAgo = timestamp ? Math.floor((Date.now() - timestamp) / 1000) : 0;
                return (
                  <div key={index} className="nudgeItem">
                    <div className="nudgeHeader">
                      <span className="nudgeNumber">#{index + 1}</span>
                      <span className="nudgeTime">{timeAgo}s ago</span>
                    </div>
                    <div className="nudgeText">{nudge}</div>
                    <div className="nudgeStatus">
                      {streaming ? "🔄 Being applied..." : "✅ Applied"}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

