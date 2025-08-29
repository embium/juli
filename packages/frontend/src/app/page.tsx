"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle, CircleDashed, ListChecks, Send, XCircle } from "lucide-react";

type Message = {
  role: "user" | "assistant";
  content: string;
};

type Step = {
  name: string;
  tool: string;
  status: "pending" | "running" | "completed" | "failed";
  output?: string | null;
  error?: string | null;
};

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000";

export default function Home() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [steps, setSteps] = useState<Step[]>([]);
  const [running, setRunning] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const prompt = input.trim();
    if (!prompt || running) return;
    setMessages((m) => [...m, { role: "user", content: prompt }]);
    setInput("");
    setRunning(true);
    setSteps([]);

    try {
      const res = await fetch(`${API_BASE}/execute-task`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });

      if (!res.ok || !res.body) {
        throw new Error(`Request failed: ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let sepIdx: number;
        while ((sepIdx = buffer.indexOf("\n\n")) !== -1) {
          const chunk = buffer.slice(0, sepIdx).trim();
          buffer = buffer.slice(sepIdx + 2);
          if (!chunk.startsWith("data:")) continue;
          const jsonStr = chunk.slice(5).trim();
          try {
            const evt = JSON.parse(jsonStr) as any;
            handleEvent(evt);
          } catch (err) {
            console.error("Failed to parse event:", chunk);
          }
        }
      }
    } catch (err: any) {
      console.error(err);
      setMessages((m) => [
        ...m,
        { role: "assistant", content: `Error: ${err?.message || "Unknown error"}` },
      ]);
    } finally {
      setRunning(false);
    }
  };

  const handleEvent = (evt: any) => {
    if (evt.event === "plan" && Array.isArray(evt.plan)) {
      const initial: Step[] = evt.plan.map((s: any) => ({
        name: s.name,
        tool: s.tool,
        status: "pending",
      }));
      setSteps(initial);
      setMessages((m) => [
        ...m,
        { role: "assistant", content: "I created a plan. Executing now..." },
      ]);
    }
    if (evt.event === "step_start") {
      setSteps((curr) => curr.map((s, i) => (i === evt.index ? { ...s, status: "running" } : s)));
    }
    if (evt.event === "step_end") {
      setSteps((curr) => curr.map((s, i) => (
        i === evt.index
          ? { ...s, status: evt.status, output: evt.output ?? null, error: evt.error ?? null }
          : s
      )));
    }
    if (evt.event === "task_end") {
      if (evt.status === "completed") {
        setMessages((m) => [...m, { role: "assistant", content: String(evt.result || "Done.") }]);
      } else {
        setMessages((m) => [...m, { role: "assistant", content: `Task failed: ${evt.error}` }]);
      }
    }
  };

  return (
    <div className="min-h-screen w-full bg-white text-gray-900 dark:bg-neutral-950 dark:text-neutral-100">
      <div className="mx-auto max-w-7xl p-4 sm:p-6">
        <h1 className="text-2xl font-semibold mb-4 flex items-center gap-2">
          <ListChecks className="h-6 w-6" /> Multi-Agent Orchestrator
        </h1>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          {/* Left: Chat */}
          <div className="border rounded-lg flex flex-col h-[70vh]">
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.length === 0 && (
                <div className="text-sm text-gray-500">Ask me to find the Q3 report, summarize it, and email the finance team.</div>
              )}
              {messages.map((msg, idx) => (
                <div key={idx} className={`p-3 rounded-md ${msg.role === "user" ? "bg-blue-50 dark:bg-blue-900/20" : "bg-neutral-50 dark:bg-neutral-800"}`}>
                  <div className="text-xs uppercase tracking-wide opacity-70 mb-1">{msg.role}</div>
                  <div className="whitespace-pre-wrap leading-relaxed">{msg.content}</div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>
            <form onSubmit={handleSubmit} className="p-3 border-t flex items-center gap-2">
              <input
                className="flex-1 px-3 py-2 rounded-md border bg-white dark:bg-neutral-900 outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., Find the Q3 financial report, summarize it, and email the finance team"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={running}
              />
              <button
                type="submit"
                disabled={running}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-md bg-blue-600 text-white disabled:opacity-60"
                title="Send"
              >
                <Send className="h-4 w-4" />
                Send
              </button>
            </form>
          </div>

          {/* Right: Execution Trace */}
          <div className="border rounded-lg h-[70vh] flex flex-col">
            <div className="p-3 border-b font-medium">Execution Trace</div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {steps.length === 0 ? (
                <div className="text-sm text-gray-500">No active task. Submit a goal to see the plan and live status here.</div>
              ) : (
                steps.map((s, i) => (
                  <div key={i} className="p-3 rounded-md bg-neutral-50 dark:bg-neutral-800">
                    <div className="flex items-center justify-between">
                      <div className="font-medium">{i + 1}. {s.name}</div>
                      <StatusBadge status={s.status} />
                    </div>
                    <div className="text-xs text-gray-500 mt-1">Tool: {s.tool}</div>
                    {s.output && (
                      <pre className="mt-2 text-sm whitespace-pre-wrap break-words bg-white/60 dark:bg-black/20 p-2 rounded">{s.output}</pre>
                    )}
                    {s.error && (
                      <div className="mt-2 text-sm text-red-600">Error: {s.error}</div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: Step["status"] }) {
  if (status === "running")
    return (
      <span className="inline-flex items-center gap-1 text-blue-600"><CircleDashed className="h-4 w-4 animate-spin" /> Running</span>
    );
  if (status === "completed")
    return (
      <span className="inline-flex items-center gap-1 text-green-600"><CheckCircle className="h-4 w-4" /> Done</span>
    );
  if (status === "failed")
    return (
      <span className="inline-flex items-center gap-1 text-red-600"><XCircle className="h-4 w-4" /> Failed</span>
    );
  return <span className="text-xs uppercase opacity-60">Pending</span>;
}

