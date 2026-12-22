"use client";

import { useEffect, useState } from "react";

export default function Home() {
  const [status, setStatus] = useState("checking...");

  useEffect(() => {
    fetch("http://localhost:4000/health")
      .then((res) => res.json())
      .then((data) => setStatus(data.status))
      .catch(() => setStatus("backend not running"));
  }, []);

  return (
    <main style={{ padding: 40 }}>
      <h1>AI Assistant</h1>
      <p>Backend status: {status}</p>
    </main>
  );
}
