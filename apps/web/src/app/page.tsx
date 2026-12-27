"use client";

import { useState } from "react";

type Message = {
  role: "user" | "ai";
  text: string;
};

export default function Home() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [analyzeText, setAnalyzeText] = useState("");
  const [analyzeResult, setAnalyzeResult] = useState<any>(null);
  const [analyzeLoading, setAnalyzeLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadResult, setUploadResult] = useState<any>(null);
  const [uploading, setUploading] = useState(false);
  const [ragQuestion, setRagQuestion] = useState("");
  const [ragResult, setRagResult] = useState<any>(null);
  const [ragLoading, setRagLoading] = useState(false);

  const sendMessage = async () => {
    if (!input.trim()) return;

    const userMessage: Message = { role: "user", text: input };
    setMessages((prev) => [...prev, userMessage, { role: "ai", text: "" }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("http://localhost:4000/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMessage.text }),
      });

      if (!res.body) throw new Error("No stream");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n\n");
        buffer = parts.pop() || "";

        for (const part of parts) {
          const line = part.trim();
          if (!line.startsWith("data:")) continue;

          const data = line.replace("data:", "").trim();
          if (data === "[DONE]") continue;

          const parsed = JSON.parse(data);
          if (parsed.text) {
            setMessages((prev) => {
              const updated = [...prev];
              const last = updated[updated.length - 1];
              updated[updated.length - 1] = {
                ...last,
                text: last.text + parsed.text,
              };
              return updated;
            });
          }
        }
      }
    } catch (error) {
      console.error("Chat error:", error);
      setMessages((prev) => {
        const updated = [...prev];
        updated[updated.length - 1] = {
          role: "ai",
          text: "Something went wrong. Check browser console.",
        };
        return updated;
      });
    } finally {
      setLoading(false);
    }
  };

  const analyze = async () => {
    if (analyzeText.trim().length < 10) return;
    setAnalyzeLoading(true);
    setAnalyzeResult(null);

    try {
      const res = await fetch("http://localhost:4000/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: analyzeText }),
      });
      const data = await res.json();
      setAnalyzeResult(data);
    } catch (error) {
      console.error("Analyze error:", error);
      setAnalyzeResult({ error: "Backend not running" });
    } finally {
      setAnalyzeLoading(false);
    }
  };

  const uploadPdf = async () => {
    if (!selectedFile) return;
    setUploading(true);
    setUploadResult(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const res = await fetch("http://localhost:4000/documents/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      setUploadResult(data);
    } catch (error) {
      console.error("Upload error:", error);
      setUploadResult({ error: "Backend not running" });
    } finally {
      setUploading(false);
    }
  };

  const askDocument = async () => {
    if (!ragQuestion.trim()) return;
    setRagLoading(true);
    setRagResult(null);

    try {
      const res = await fetch("http://localhost:4000/documents/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: ragQuestion }),
      });
      const data = await res.json();
      setRagResult(data);
    } catch (error) {
      console.error("RAG error:", error);
      setRagResult({ error: "Backend not running" });
    } finally {
      setRagLoading(false);
    }
  };

  return (
    <main style={{ padding: 40, maxWidth: 700, margin: "0 auto" }}>
      <h1>AI Assistant</h1>

      <div>
        {messages.map((msg, index) => (
          <p key={index}>
            <strong>{msg.role === "user" ? "You" : "AI"}:</strong> {msg.text}
          </p>
        ))}
        {loading && <p>AI is thinking...</p>}
      </div>

      <div style={{ display: "flex", gap: 8, marginTop: 20 }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          placeholder="Ask something..."
          style={{ flex: 1, padding: 10 }}
        />
        <button onClick={sendMessage} disabled={loading}>
          Send
        </button>
      </div>

      <hr style={{ margin: "40px 0" }} />
      <h2>Analyze Text</h2>
      <textarea
        value={analyzeText}
        onChange={(e) => setAnalyzeText(e.target.value)}
        placeholder="Paste any paragraph here..."
        rows={5}
        style={{ width: "100%", padding: 10 }}
      />
      <button
        onClick={analyze}
        disabled={analyzeLoading}
        style={{ marginTop: 8 }}
      >
        {analyzeLoading ? "Analyzing..." : "Analyze"}
      </button>

      {analyzeResult && !analyzeResult.error && (
        <div style={{ marginTop: 20 }}>
          <p>
            <strong>Title:</strong> {analyzeResult.title}
          </p>
          <p>
            <strong>Summary:</strong> {analyzeResult.summary}
          </p>
          <p>
            <strong>Category:</strong> {analyzeResult.category}
          </p>
          <p>
            <strong>Keywords:</strong> {analyzeResult.keywords?.join(", ")}
          </p>
        </div>
      )}
      {analyzeResult?.error && <p>{analyzeResult.error}</p>}

      <hr style={{ margin: "40px 0" }} />
      <h2>Upload PDF</h2>
      <input
        type="file"
        accept="application/pdf"
        onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
      />
      <button
        onClick={uploadPdf}
        disabled={!selectedFile || uploading}
        style={{ marginLeft: 8 }}
      >
        {uploading ? "Uploading..." : "Upload"}
      </button>

      {uploadResult && !uploadResult.error && (
        <p style={{ marginTop: 12 }}>
          Uploaded: {uploadResult.title} | Chunks: {uploadResult.totalChunks} |
          Characters: {uploadResult.totalCharacters}
        </p>
      )}
      {uploadResult?.error && <p>{uploadResult.error}</p>}

      <hr style={{ margin: "40px 0" }} />
      <h2>Ask Document</h2>
      <div style={{ display: "flex", gap: 8 }}>
        <input
          value={ragQuestion}
          onChange={(e) => setRagQuestion(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && askDocument()}
          placeholder="Ask from uploaded PDF..."
          style={{ flex: 1, padding: 10 }}
        />
        <button onClick={askDocument} disabled={ragLoading}>
          {ragLoading ? "Asking..." : "Ask"}
        </button>
      </div>

      {ragResult && !ragResult.error && (
        <div style={{ marginTop: 20 }}>
          <p>
            <strong>Answer:</strong> {ragResult.answer}
          </p>
          <p>
            <strong>Sources:</strong>{" "}
            {ragResult.sources
              ?.map(
                (source: any) =>
                  `Chunk ${source.chunkIndex} (distance ${source.distance.toFixed(3)})`,
              )
              .join(", ")}
          </p>
        </div>
      )}
      {ragResult?.error && <p>{ragResult.error}</p>}
    </main>
  );
}
