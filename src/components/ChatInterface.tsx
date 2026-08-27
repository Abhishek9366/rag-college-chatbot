"use client";

import { useState, useRef, useEffect } from "react";
import MarkdownRenderer from "@/components/MarkdownRenderer";
import { ChatMessage, Citation } from "@/types";
import CitationCard from "@/components/CitationCard";
import {
  Send,
  Bot,
  User,
  Sparkles,
  RefreshCw,
  HelpCircle,
  BookOpen,
  Calendar,
  DollarSign,
  Building,
} from "lucide-react";

const STARTER_PROMPTS = [
  {
    icon: Calendar,
    title: "Academic Calendar",
    query: "When do the mid-semester exams and semester holidays begin?",
  },
  {
    icon: DollarSign,
    title: "Tuition & Fee Policy",
    query: "What is the fee payment schedule, late fee fine, and refund policy?",
  },
  {
    icon: BookOpen,
    title: "Grading & Attendance",
    query: "What is the minimum attendance requirement and grading scale to qualify for semester exams?",
  },
  {
    icon: Building,
    title: "Hostel & Facilities",
    query: "What are the hostel admission procedures and campus library timings?",
  },
];

export default function ChatInterface() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome-1",
      role: "assistant",
      content: `### Welcome to CampusAI 👋
I am your official **College Knowledge Assistant**, powered by retrieval-augmented generation. 

Ask me anything about **admissions, semester syllabus, academic schedules, grading criteria, fee structures, faculty contacts, or campus rules**. Every answer is strictly grounded in official documents with exact page citations.`,
      timestamp: new Date().toISOString(),
    },
  ]);

  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSendMessage = async (textToSend?: string) => {
    const query = textToSend || input.trim();
    if (!query || isLoading) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: query,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      // Build conversation history (excluding welcome message if user wants clean context)
      const history = messages
        .filter((m) => m.id !== "welcome-1")
        .slice(-6)
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, history }),
      });

      const data = await res.json();

      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: data.answer || "I could not retrieve an answer at this time.",
        citations: data.citations || [],
        isUnknownFallback: data.isUnknownFallback,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content:
            "⚠️ An error occurred while communicating with the college search engine. Please check your network or server status.",
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleClearChat = () => {
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: "assistant",
        content:
          "Chat history cleared. How can I help you today with your college queries?",
        timestamp: new Date().toISOString(),
      },
    ]);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] max-w-5xl mx-auto px-4 sm:px-6 py-4">
      {/* Top action header */}
      <div className="flex items-center justify-between pb-3 mb-2 border-b border-slate-800/80 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span className="font-medium text-slate-300">RAG Pipeline Connected</span>
          <span className="hidden sm:inline text-slate-500">• Grounded Vector Search</span>
        </div>
        <button
          onClick={handleClearChat}
          className="flex items-center gap-1 hover:text-slate-200 transition-colors p-1 rounded hover:bg-slate-800/60"
          title="Reset chat"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Clear Chat</span>
        </button>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-2 pb-4">
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={msg.id}
              className={`flex gap-3 sm:gap-4 ${
                isUser ? "justify-end" : "justify-start"
              }`}
            >
              {!isUser && (
                <div className="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center flex-shrink-0 text-indigo-400">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-[88%] sm:max-w-[80%] rounded-2xl p-4 transition-all shadow-md ${
                  isUser
                    ? "bg-gradient-to-r from-indigo-600 to-indigo-700 text-white rounded-br-none"
                    : "glass-card text-slate-200 rounded-bl-none border border-slate-800/90"
                }`}
              >
                <div className="text-slate-200">
                  <MarkdownRenderer content={msg.content} />
                </div>

                {/* Citations block for assistant messages */}
                {!isUser && msg.citations && msg.citations.length > 0 && (
                  <CitationCard citations={msg.citations} />
                )}

                <div className="mt-2 flex items-center justify-end gap-1.5 text-[10px] text-slate-400">
                  <span>
                    {new Date(msg.timestamp).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              </div>

              {isUser && (
                <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center flex-shrink-0 text-slate-300">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          );
        })}

        {isLoading && (
          <div className="flex gap-3 sm:gap-4 justify-start">
            <div className="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center flex-shrink-0 text-indigo-400 animate-pulse">
              <Bot className="w-4 h-4" />
            </div>
            <div className="glass-card rounded-2xl rounded-bl-none p-4 border border-slate-800/90 flex items-center gap-3">
              <div className="flex gap-1.5 items-center">
                <span className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce"></span>
                <span className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce [animation-delay:0.2s]"></span>
                <span className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce [animation-delay:0.4s]"></span>
              </div>
              <span className="text-xs text-slate-400 font-medium">
                Searching college knowledge base & formulating grounded answer...
              </span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Starter Prompts (shown when only welcome message exists) */}
      {messages.length <= 1 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
          {STARTER_PROMPTS.map((prompt, idx) => {
            const Icon = prompt.icon;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleSendMessage(prompt.query)}
                className="flex items-start gap-2.5 p-2.5 rounded-xl border border-slate-800/80 bg-slate-900/40 hover:bg-slate-800/60 hover:border-indigo-500/40 text-left transition-all group"
              >
                <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 group-hover:bg-indigo-500/20 transition-colors">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-200 group-hover:text-indigo-300 transition-colors">
                    {prompt.title}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">{prompt.query}</p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Chat Input Bar */}
      <div className="relative glass-panel rounded-2xl border border-slate-800 p-1.5 focus-within:border-indigo-500/60 focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all glow-effect">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center gap-2"
        >
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
            placeholder="Ask anything about college courses, exams, fees, syllabus, policies..."
            className="flex-1 bg-transparent px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-600 text-white font-medium disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-md shadow-indigo-600/30 flex-shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
      <p className="text-[11px] text-slate-500 text-center mt-2">
        CampusAI answers are strictly verified against official documents. Verify critical deadlines with the department.
      </p>
    </div>
  );
}
