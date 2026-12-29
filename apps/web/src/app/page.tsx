"use client";

import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

type Source = {
  title: string;
  chunkIndex: number;
  snippet: string;
  distance: number;
};

type Ticket = {
  id: string;
  title: string;
  description: string;
  priority: string;
  status: string;
  email?: string;
};

type Message = {
  role: "user" | "ai";
  text: string;
  sources?: Source[];
  ticket?: Ticket;
};

type UploadResult = {
  title?: string;
  totalChunks?: number;
  error?: string;
};

type HistoryMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
};

type ToolResult = {
  tool: string;
  answer?: string;
  sources?: Source[];
  ticket?: Ticket;
};

type AgentResponse = {
  text?: string;
  error?: string;
  conversationId?: string;
  toolResults?: ToolResult[];
};

const welcomeMessage: Message = {
  role: "ai",
  text: "Hello, I am your support agent. Ask question from uploaded document, report a problem, or check ticket status by email.",
};

export default function Home() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([welcomeMessage]);
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null);
  const [uploading, setUploading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    const savedId = localStorage.getItem("conversationId");
    if (!savedId) return;

    fetch(`${API_URL}/api/v1/agent/conversations/${savedId}/messages`)
      .then((res) => res.json())
      .then((data: { messages?: HistoryMessage[] }) => {
        setConversationId(savedId);
        if (data.messages?.length) {
          setMessages(
            data.messages.map((item) => ({
              role: item.role === "assistant" ? "ai" : "user",
              text: item.content,
            })),
          );
        }
      })
      .catch((error) => console.error("History load error:", error));
  }, []);

  const startNewChat = () => {
    localStorage.removeItem("conversationId");
    setConversationId(undefined);
    setMessages([welcomeMessage]);
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const userText = input;
    setMessages((prev) => [...prev, { role: "user", text: userText }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/api/v1/agent/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userText, conversationId }),
      });
      const data: AgentResponse = await res.json();

      if (data.conversationId) {
        setConversationId(data.conversationId);
        localStorage.setItem("conversationId", data.conversationId);
      }

      const searchResult = data.toolResults?.find(
        (item) => item.tool === "searchDocuments",
      );
      const ticketResult = data.toolResults?.find((item) => item.ticket);

      setMessages((prev) => [
        ...prev,
        {
          role: "ai",
          text: data.text || data.error || "Something went wrong.",
          sources: searchResult?.sources,
          ticket: ticketResult?.ticket,
        },
      ]);
    } catch (error) {
      console.error("Agent error:", error);
      setMessages((prev) => [
        ...prev,
        { role: "ai", text: "Backend not running. Please start API server." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const uploadPdf = async () => {
    if (!selectedFile || uploading) return;
    setUploading(true);
    setUploadResult(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const res = await fetch(`${API_URL}/api/v1/documents/upload`, {
        method: "POST",
        body: formData,
      });
      const data: UploadResult = await res.json();
      setUploadResult(data);
    } catch (error) {
      console.error("Upload error:", error);
      setUploadResult({ error: "Backend not running" });
    } finally {
      setUploading(false);
    }
  };

  return (
    <main className="h-screen overflow-hidden bg-slate-100">
      <div className="mx-auto flex h-full max-w-6xl flex-col md:flex-row">
        <aside className="w-full shrink-0 overflow-y-auto border-b bg-white p-6 md:w-80 md:border-b-0 md:border-r">
          <h1 className="text-2xl font-bold text-slate-900">Support Agent</h1>
          <p className="mt-2 text-sm text-slate-600">
            RAG answers from documents. Agent creates and checks support
            tickets.
          </p>

          <button
            onClick={startNewChat}
            className="mt-4 w-full rounded-lg border px-4 py-2 text-sm text-slate-900 cursor-pointer"
          >
            New Chat
          </button>

          <div className="mt-8">
            <h2 className="font-semibold text-slate-900">Upload Document</h2>
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              className="mt-3 w-full text-sm text-slate-900 cursor-pointer"
            />
            <button
              onClick={uploadPdf}
              disabled={!selectedFile || uploading}
              className="mt-3 w-full rounded-lg bg-slate-900 px-4 py-2 text-white disabled:opacity-50 cursor-pointer"
            >
              {uploading ? "Uploading..." : "Upload PDF"}
            </button>
            {uploadResult && !uploadResult.error && (
              <p className="mt-3 rounded-lg bg-green-50 p-3 text-sm text-green-800">
                Uploaded: {uploadResult.title}
                <br />
                Chunks: {uploadResult.totalChunks}
              </p>
            )}
            {uploadResult?.error && (
              <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {uploadResult.error}
              </p>
            )}
          </div>

          <div className="mt-8 rounded-lg bg-slate-50 p-4 text-sm text-slate-700">
            <p className="font-semibold">Try these:</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>What is the notice period?</li>
              <li>My login is not working.</li>
              <li>Please create ticket. My email is dhiraj@test.com</li>
              <li>Ticket status? My email is dhiraj@test.com</li>
            </ul>
          </div>
        </aside>

        <section className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-4 overflow-y-auto p-6">
            {messages.map((msg, index) => (
              <div
                key={index}
                className={
                  msg.role === "user"
                    ? "flex justify-end"
                    : "flex justify-start"
                }
              >
                <div
                  className={
                    msg.role === "user"
                      ? "max-w-[80%] rounded-2xl bg-slate-900 px-4 py-3 text-white"
                      : "max-w-[80%] rounded-2xl bg-white px-4 py-3 text-slate-900 shadow"
                  }
                >
                  <div className="prose prose-sm max-w-none text-sm [&_p]:my-1 [&_ul]:my-1 [&_ol]:my-1">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {msg.text}
                    </ReactMarkdown>
                  </div>

                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {msg.sources.map((source, sourceIndex) => (
                        <div
                          key={sourceIndex}
                          className="rounded-lg bg-slate-50 p-3 text-xs"
                        >
                          <p className="font-semibold">{source.title}</p>
                          <p className="mt-1 text-slate-600">
                            {source.snippet}...
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {msg.ticket && (
                    <div className="mt-3 rounded-lg bg-blue-50 p-3 text-xs text-blue-900">
                      <p className="font-semibold">
                        Ticket: {msg.ticket.title}
                      </p>
                      <p>Status: {msg.ticket.status}</p>
                      <p>Priority: {msg.ticket.priority}</p>
                      <p className="break-all">ID: {msg.ticket.id}</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
            {loading && (
              <p className="text-sm text-slate-500">Agent is thinking...</p>
            )}
          </div>

          <div className="border-t bg-white p-4">
            <div className="flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                placeholder="Ask question or report problem..."
                className="flex-1 rounded-lg border px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900"
              />
              <button
                onClick={sendMessage}
                disabled={loading}
                className="rounded-lg bg-slate-900 px-5 py-3 text-sm text-white disabled:opacity-50 cursor-pointer"
              >
                Send
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
