# 🎓 CampusAI - RAG-Based College Chatbot

[![Next.js](https://img.shields.io/badge/Next.js-14.2-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue?logo=typescript)](https://www.typescriptlang.org/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-38bdf8?logo=tailwindcss)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-pgvector-3ecf8e?logo=supabase)](https://supabase.com/)
[![Google Gemini](https://img.shields.io/badge/Google%20Gemini-2.5%20Flash-4285F4?logo=google)](https://aistudio.google.com/)
[![Vercel](https://img.shields.io/badge/Deploy-Vercel-black?logo=vercel)](https://vercel.com/)

---

## 1. Project Name
**CampusAI: Production-Grade RAG-Based Academic & College Intelligence Assistant** ||
**Live Demo:** [rag-college-chatbot.vercel.app](https://rag-college-chatbot.vercel.app)

---

## 2. Problem Statement
Navigating university academic guidelines, exam schedules, fee payment deadlines, course syllabi, and campus policies across lengthy PDF documents and disparate departmental web pages is time-consuming and prone to misinterpretation for students and faculty.

**CampusAI** solves this by providing a centralized, intelligent conversational assistant powered by **Retrieval-Augmented Generation (RAG)**. It extracts knowledge directly from official college handbooks, regulations, and FAQs, providing instant, strictly fact-checked answers accompanied by **exact document citations and page numbers**, while preventing hallucinations through confidence threshold guardrails.

---

## 3. Features

### 🚀 Core Features
- **Grounded Semantic Retrieval (RAG Pipeline)**: Queries are vectorized and matched against official college handbooks using high-dimensional cosine similarity.
- **Zero-Hallucination Guardrails**: If query similarity falls below the confidence threshold, the AI strictly responds with:
  > *"I'm sorry, but I don't have that information in the college database. Please reach out to the campus administration or academic office for assistance."*
- **Source Citation & Snippet Inspector**: Every response cites the exact document title and page number used to generate the answer with expandable snippet previews.
- **Multi-Format Ingestion Pipeline**: Admin drag-and-drop ingestion supporting multi-page **PDFs** (`pdf-parse`), **Plain Text/Markdown** (`.txt`, `.md`), and structured **FAQ JSON** files.
- **Hierarchical Text Chunking**: Recursive character text splitter (`chunkSize: 1000`, `chunkOverlap: 200`) preserving semantic cohesion across section and table boundaries.
- **Role-Based Access Control (RBAC)**: Secure separation between **Student Chat** and protected **Admin Management Dashboard**.
- **Modern Glassmorphic UI**: Responsive interface built with dark mode aesthetics, interactive starter cards, and streaming chat feedback.

### 🌟 Bonus Features
- **Multi-Vector Database Engine**: Native support for **Supabase (`pgvector`)** with HNSW indexing, **Pinecone Serverless**, and a local in-memory fallback store for offline testing.
- **Multi-LLM / Embeddings Provider**: Seamless switching between **Google Gemini (Gemini 2.5 Flash + Gemini Embeddings)** and **OpenAI (GPT-4o-mini + text-embedding-3-small)**.
- **1-Click Sample Regulations Loader**: Built-in sample academic regulations generator for instant testing and evaluation.

---

## 4. Technology Stack

| Layer | Technology / Service |
| :--- | :--- |
| **Frontend Framework** | [Next.js 14+ (App Router)](https://nextjs.org/), React 18 |
| **Styling & Icons** | [Tailwind CSS](https://tailwindcss.com/), [Lucide React](https://lucide.dev/), Custom Glassmorphic CSS Tokens |
| **Backend & API** | Next.js Serverless Route Handlers (`/api/chat`, `/api/documents`, `/api/auth`) |
| **Vector Database** | [Supabase PostgreSQL](https://supabase.com/) with `pgvector` & HNSW indexing / [Pinecone](https://www.pinecone.io/) |
| **Embeddings Model** | Google `gemini-embedding-001` (768-dim) / OpenAI `text-embedding-3-small` (1536-dim) |
| **LLM Reasoning Engine** | Google `gemini-2.5-flash` / OpenAI `gpt-4o-mini` |
| **Document Processing** | `pdf-parse`, Custom Recursive Text Chunker |
| **Authentication** | JWT cookie-based session with Role-Based Route Enforcement (`Student` vs `Admin`) |
| **Deployment** | [Vercel](https://vercel.com/) |

---

## 5. Screenshots
<img width="1366" height="629" alt="image" src="https://github.com/user-attachments/assets/9a3c5fca-da2a-43ef-8732-ed1c82198e91" />


## 6. Live Demo
- **Deployed Application URL**:https://rag-college-chatbot-1brnzmh4p-abhishek9366.vercel.app/ 

---

## 7. Backend
- **API Base URL**: `https://rag-college-chatbot.vercel.app/api`
  - `POST /api/chat` — Semantic vector search, context injection, and grounded generation
  - `GET /api/documents` — List active documents and indexed vector chunks
  - `POST /api/documents` — Ingest, parse, chunk, embed, and store new documents
  - `DELETE /api/documents?id=:id` — Delete document and cascade remove vectors
  - `POST /api/auth/login` — Dual-role authentication portal

---

## 8. Setup Instructions

Follow these steps to run the application locally on your machine:

### Prerequisites
- [Node.js](https://nodejs.org/) (version 18.x or higher)
- [npm](https://www.npmjs.com/) or [pnpm](https://pnpm.io/)
- A free [Google AI Studio](https://aistudio.google.com/) account (or OpenAI account)
- A free [Supabase](https://supabase.com/) account

### Step 1: Clone the Repository
```bash
git clone https://github.com/Abhishek9366/rag-college-chatbot.git
cd rag-college-chatbot
```

### Step 2: Install Dependencies
```bash
npm install --legacy-peer-deps
```

### Step 3: Configure Environment Variables
Copy `.env.example` to create your local `.env.local` file:
```bash
cp .env.example .env.local
```
Fill in your API keys and database credentials (see Section 9).

### Step 4: Initialize Supabase Vector Database
1. Open your [Supabase Project Dashboard](https://supabase.com/dashboard) and navigate to **SQL Editor**.
2. Copy the SQL script from `supabase_schema.sql`.
3. Paste and click **Run** to create the tables, HNSW index, and `match_chunks` stored procedure.

### Step 5: Start the Development Server
```bash
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

## 9. Environment Variables



> [!IMPORTANT]
> **Security Notice**: Never commit `.env` or `.env.local` containing actual API keys or passwords to GitHub. The `.gitignore` file is preconfigured to ignore all local environment secrets.

---

## 10. Verification & Architecture Highlights

- **Verified Anti-Hallucination**: Queries without supporting context in the vector database trigger the fallback mechanism with zero hallucinations.
- **Accurate Source Mapping**: Each retrieved answer is linked directly to the document chunk and page number from which the knowledge was synthesized.
- **Serverless & Scalable**: Next.js App Router architecture deploys seamlessly to Vercel with zero cold-start database connection overhead via Supabase.
