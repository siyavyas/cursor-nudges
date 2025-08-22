import { useState } from "react";

export default function Sidebar({
  todos, setTodos, currentId, setCurrentId,
  onStart, onStop, onNudge, streaming
}) {
  const [newTodo, setNewTodo] = useState("");
  const [nudge, setNudge] = useState("");

  const addTodo = () => {
    const text = newTodo.trim();
    if (!text) return;
    const id = Date.now();
    setTodos([...todos, { id, text }]);
    setNewTodo("");
  };

  const removeTodo = (id) => {
    setTodos(todos.filter(t => t.id !== id));
    if (id === currentId && todos.length) {
      const first = todos.find(t => t.id !== id);
      if (first) setCurrentId(first.id);
    }
  };

  const move = (id, dir) => {
    const idx = todos.findIndex(t => t.id === id);
    if (idx < 0) return;
    const arr = [...todos];
    const swapIdx = idx + (dir === "up" ? -1 : 1);
    if (swapIdx < 0 || swapIdx >= arr.length) return;
    [arr[idx], arr[swapIdx]] = [arr[swapIdx], arr[idx]];
    setTodos(arr);
  };

  const sendNudgeNow = () => {
    const hint = nudge.trim();
    if (!hint) return;
    
    // Simple and reliable nudge classification
    const lowerHint = hint.toLowerCase();
    
    // Restart nudges - fundamental changes that require starting over
    const isRestart = 
      lowerHint.includes('prefer') ||
      lowerHint.includes('instead of') ||
      lowerHint.includes('use ') ||
      lowerHint.includes('switch to') ||
      lowerHint.includes('change to') ||
      lowerHint.includes('replace') ||
      lowerHint.includes('rewrite') ||
      lowerHint.includes('start over') ||
      (lowerHint.includes('in ') && (
        lowerHint.includes('javascript') ||
        lowerHint.includes('python') ||
        lowerHint.includes('java') ||
        lowerHint.includes('typescript') ||
        lowerHint.includes('c++') ||
        lowerHint.includes('c#') ||
        lowerHint.includes('go') ||
        lowerHint.includes('rust')
      ));
    
    const type = isRestart ? 'restart' : 'continue';
    
    console.log(`Nudge classification: "${hint}" -> ${type}`);
    onNudge(hint, type);
    setNudge("");
  };

  return (
    <div className="panel left">
      <div className="panelHeader">
        <div>
          <div className="title">🗂️ To-Dos</div>
          <div className="subtitle">Pick one, run, and nudge mid-way</div>
        </div>
      </div>

      <div className="todoList">
        {todos.map((t) => (
          <div
            key={t.id}
            className={`todoItem ${currentId === t.id ? "active" : ""}`}
            onClick={() => setCurrentId(t.id)}
          >
            <div className="todoText">{t.text}</div>
            <div className="todoActions">
              <button className="iconBtn" onClick={(e) => { e.stopPropagation(); move(t.id, "up"); }}>↑</button>
              <button className="iconBtn" onClick={(e) => { e.stopPropagation(); move(t.id, "down"); }}>↓</button>
              <button className="iconBtn danger" onClick={(e) => { e.stopPropagation(); removeTodo(t.id); }}>✕</button>
            </div>
          </div>
        ))}
      </div>

      <div className="adder">
        <input
          className="input"
          placeholder="New task…"
          value={newTodo}
          onChange={(e) => setNewTodo(e.target.value)}
        />
        <button className="btn" onClick={addTodo}>＋ Add</button>
      </div>

      <div className="nudgeBox">
        <div className="subtitle" style={{ marginBottom: 6 }}>✏️ Context Nudge</div>
        <input
          className="input"
          placeholder="e.g. 'Prefer Java' (restart) or 'Add comments' (continue)"
          value={nudge}
          onChange={(e) => setNudge(e.target.value)}
        />
        <button className="btn primary" onClick={sendNudgeNow} disabled={!streaming}>
          Send Nudge (live)
        </button>
        <div className="hint" style={{ fontSize: '12px', marginTop: '4px' }}>
          "Prefer Java" = restart, "Add comments" = continue. Each nudge is independent.
        </div>
        {!streaming && <div className="hint">Start the task to enable live nudges.</div>}
      </div>
    </div>
  );
}

