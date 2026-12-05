
import { useEffect, useRef, useState } from "react";
import "./App.css";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";


const API_URL =
  `${import.meta.env.VITE_API_URL}/api/chat`;

const initialMessage = {
  role: "assistant",
  content:
    "Hello! 👋 Welcome to Zynkly. I'm your AI cleaning assistant. How can I help you today?"
};

function App() {
  const [messages, setMessages] = useState([initialMessage]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({
      behavior: "smooth"
    });
  }, [messages, loading]);

  const sendMessage = async (e) => {
    e?.preventDefault();

    const text = input.trim();

    if (!text || loading) return;

    const updatedMessages = [
      ...messages,
      {
        role: "user",
        content: text
      }
    ];

    setMessages(updatedMessages);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          messages: updatedMessages.map(({ role, content }) => ({
            role,
            content
          }))
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Something went wrong.");
      }

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: data.reply
        }
      ]);

    } catch (error) {
      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content:
            "Sorry! I'm having trouble connecting right now. Please try again in a moment."
        }
      ]);

      console.error("Chat error:", error);

    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    if (loading) return;
    setMessages([initialMessage]);
  };

  return (
    <div className="app-container">
      <div className="chat-window">

        {/* Header */}
        <header className="chat-header">
          <div className="brand">
            <div className="brand-logo">Z</div>

            <div>
              <h2>Zynkly AI</h2>
              <div className="online-status">
                <span className="status-dot"></span>
                AI Assistant
              </div>
            </div>
          </div>

          <button
            className="clear-button"
            onClick={clearChat}
            disabled={loading}
          >
            New Chat
          </button>
        </header>

        {/* Messages */}
        <main className="chat-body">
          <div className="date-label">
            Welcome to Zynkly
          </div>

          {messages.map((message, index) => (
            <div
              key={index}
              className={`message-row ${message.role}`}
            >
              {message.role === "assistant" && (
                <div className="avatar">Z</div>
              )}

              <div className="message-content">
                <div className="message-name">
                  {message.role === "assistant"
                    ? "Zynkly AI"
                    : "You"}
                </div>

                <div className="message-bubble">
  {message.role === "assistant" ? (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        a: ({ children, href }) => (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
          >
            {children}
          </a>
        )
      }}
    >
      {message.content}
    </ReactMarkdown>
  ) : (
    message.content
  )}
</div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="message-row assistant">
              <div className="avatar">Z</div>

              <div className="message-content">
                <div className="message-name">
                  Zynkly AI
                </div>

                <div className="message-bubble typing">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
          )}

          <div ref={chatEndRef}></div>
        </main>

        {/* Input */}
        <footer className="chat-footer">
          <form onSubmit={sendMessage} className="input-area">
            <input
              type="text"
              placeholder="Ask anything about Zynkly..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
            />

            <button
              type="submit"
              className="send-button"
              disabled={!input.trim() || loading}
            >
              ➤
            </button>
          </form>

          <p className="footer-note">
            Powered by NVIDIA Nemotron · Zynkly AI
          </p>
        </footer>

      </div>
    </div>
  );
}

export default App;
