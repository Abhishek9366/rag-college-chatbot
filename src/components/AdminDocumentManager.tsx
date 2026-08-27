"use client";

import { useState, useEffect, useRef } from "react";
import { CollegeDocument } from "@/types";
import { formatBytes, formatDate } from "@/lib/utils";
import {
  UploadCloud,
  FileText,
  Trash2,
  CheckCircle,
  AlertCircle,
  Loader2,
  RefreshCw,
  PlusCircle,
  Sparkles,
  Database,
  FileCode,
  Layers,
} from "lucide-react";

export default function AdminDocumentManager() {
  const [documents, setDocuments] = useState<CollegeDocument[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Direct Text / FAQ input state
  const [activeTab, setActiveTab] = useState<"file" | "manual">("file");
  const [manualTitle, setManualTitle] = useState("");
  const [manualContent, setManualContent] = useState("");
  const [manualType, setManualType] = useState<"txt" | "faq">("txt");

  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchDocuments = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await fetch("/api/documents");
      const data = await res.json();
      if (data.documents) {
        setDocuments(data.documents);
      }
    } catch (err: any) {
      setError("Failed to load documents: " + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setError(null);
    setUploadStatus(`Reading "${file.name}" & extracting chunks...`);

    const formData = new FormData();
    formData.append("file", file);

    try {
      setUploadStatus("Splitting text recursively & generating vector embeddings...");
      const res = await fetch("/api/documents", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to ingest document");
      }

      setUploadStatus(`Done! Indexed ${data.chunksCount} chunks into vector store.`);
      setTimeout(() => setUploadStatus(null), 4000);
      fetchDocuments();
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err: any) {
      setError(err.message);
      setUploadStatus(null);
    } finally {
      setIsUploading(false);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim() || !manualContent.trim()) return;

    setIsUploading(true);
    setError(null);
    setUploadStatus("Processing text & embedding chunks...");

    const formData = new FormData();
    formData.append("title", manualTitle.trim());
    formData.append("content", manualContent.trim());
    formData.append("type", manualType);

    try {
      const res = await fetch("/api/documents", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to ingest text");

      setUploadStatus(`Indexed ${data.chunksCount} chunks successfully.`);
      setTimeout(() => setUploadStatus(null), 4000);
      setManualTitle("");
      setManualContent("");
      fetchDocuments();
    } catch (err: any) {
      setError(err.message);
      setUploadStatus(null);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this document and remove its vector embeddings?")) {
      return;
    }

    try {
      const res = await fetch(`/api/documents?id=${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setDocuments((prev) => prev.filter((d) => d.id !== id));
      } else {
        const data = await res.json();
        alert(data.error || "Failed to delete document");
      }
    } catch (err: any) {
      alert("Error deleting document: " + err.message);
    }
  };

  // Sample College Policy Loader for Quick Admin Testing
  const handleLoadSampleDocument = async () => {
    setManualTitle("2026_College_Academic_Regulations");
    setManualType("txt");
    setManualContent(`# Apex Institute of Technology & Sciences - Academic Regulations 2026

## 1. Attendance Policy & Eligibility
- Minimum mandatory attendance is **75%** in each registered course to be eligible to sit for end-semester examinations.
- Condonation for medical reasons (between 65% and 74%) may be granted by the Dean of Academic Affairs upon submission of verified medical certificates within 7 days.
- Students with attendance below 65% must repeat the course during the summer remedial term.

## 2. Examination & Grading Criteria
- Internal Assessment (Midterms, Quizzes, Assignments): **40% weightage**
- End-Semester Final Examination: **60% weightage**
- Passing Grade: A minimum of **40% in the final exam** AND an overall aggregate of **45%** in the course.
- Relative Grading Scale:
  * Grade S: 90% - 100% (10 Grade Points)
  * Grade A: 80% - 89% (9 Grade Points)
  * Grade B: 70% - 79% (8 Grade Points)
  * Grade C: 60% - 69% (7 Grade Points)
  * Grade D: 45% - 59% (6 Grade Points)
  * Grade F: Below 45% (0 Grade Points - Re-examination required)

## 3. Fee Structure & Payment Deadlines
- Semester Tuition Fee: $4,500 per semester for Engineering, $3,800 for Arts & Sciences.
- Fee Payment Due Date: 15th August for Fall Semester; 15th January for Spring Semester.
- Late Fee Fine: $50 for payments within 15 days of deadline; $150 thereafter until 30 days.
- Refund Policy: 100% refund (minus $100 processing fee) if withdrawal requested within 15 days of semester commencement. 50% refund within 30 days. No refund after 30 days.

## 4. Hostel & Campus Timings
- Campus Gates Curfew: 10:00 PM for all residential hostels.
- Central Library Timings: 8:00 AM to 11:00 PM on weekdays; 9:00 AM to 6:00 PM on weekends.
- Medical Center: Open 24/7 with emergency ambulance on campus (Contact ext: 4444).`);
    setActiveTab("manual");
  };

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2.5">
            <Database className="w-5 h-5 text-indigo-400" />
            Document Ingestion & Knowledge Base Management
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Upload PDFs, text handbooks, or FAQs. The system automatically chunks documents, generates embeddings, and indexes them in the Vector Database.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={handleLoadSampleDocument}
            type="button"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Load Sample Regulations
          </button>
          <button
            onClick={fetchDocuments}
            type="button"
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
            title="Refresh list"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Notifications */}
      {uploadStatus && (
        <div className="p-4 rounded-xl bg-indigo-950/60 border border-indigo-500/40 text-indigo-200 flex items-center gap-3 text-sm animate-pulse-subtle">
          <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
          <span>{uploadStatus}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 flex items-center gap-3 text-sm">
          <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Ingestion Control Box */}
      <div className="glass-card p-6 rounded-2xl border border-slate-800">
        <div className="flex items-center gap-4 mb-6 border-b border-slate-800 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab("file")}
            className={`flex items-center gap-2 pb-2 text-sm font-semibold transition-colors relative ${
              activeTab === "file"
                ? "text-indigo-400 after:absolute after:bottom-[-13px] after:left-0 after:right-0 after:h-[2px] after:bg-indigo-500"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <UploadCloud className="w-4 h-4" />
            Upload File (PDF / TXT / JSON)
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("manual")}
            className={`flex items-center gap-2 pb-2 text-sm font-semibold transition-colors relative ${
              activeTab === "manual"
                ? "text-indigo-400 after:absolute after:bottom-[-13px] after:left-0 after:right-0 after:h-[2px] after:bg-indigo-500"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <FileCode className="w-4 h-4" />
            Direct Text / FAQ Editor
          </button>
        </div>

        {activeTab === "file" ? (
          <div className="border-2 border-dashed border-slate-700/80 hover:border-indigo-500/60 rounded-xl p-8 text-center transition-all bg-slate-900/30">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,.json,.md"
              onChange={handleFileUpload}
              disabled={isUploading}
              className="hidden"
              id="file-upload"
            />
            <label
              htmlFor="file-upload"
              className="cursor-pointer flex flex-col items-center justify-center gap-3"
            >
              <div className="w-14 h-14 rounded-2xl bg-indigo-600/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 group-hover:scale-105 transition-transform">
                <UploadCloud className="w-7 h-7" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-200">
                  Click to upload or drag and drop college files
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Supports PDF documents, plain text guidelines, and FAQ JSON (up to 25MB)
                </p>
              </div>
              <span className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/25 transition-all mt-2">
                Choose Document
              </span>
            </label>
          </div>
        ) : (
          <form onSubmit={handleManualSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Document Title / Topic
                </label>
                <input
                  type="text"
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  placeholder="e.g. 2026 Fee Structure & Scholarship Guidelines"
                  className="w-full bg-slate-900/70 border border-slate-700/80 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Content Type
                </label>
                <select
                  value={manualType}
                  onChange={(e) => setManualType(e.target.value as any)}
                  className="w-full bg-slate-900/70 border border-slate-700/80 rounded-xl px-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                >
                  <option value="txt">General Text / Policy</option>
                  <option value="faq">Q&A / FAQ Format</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Document Content (Markdown / Plain Text)
              </label>
              <textarea
                value={manualContent}
                onChange={(e) => setManualContent(e.target.value)}
                rows={8}
                placeholder="Paste full text, policies, syllabus, or FAQ pairs here..."
                className="w-full bg-slate-900/70 border border-slate-700/80 rounded-xl p-4 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-mono text-xs leading-relaxed"
                required
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isUploading || !manualTitle || !manualContent}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50 transition-all shadow-lg shadow-indigo-600/25"
              >
                {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlusCircle className="w-4 h-4" />}
                <span>Chunk, Embed & Index Document</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Indexed Documents Table */}
      <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-400" />
            <h3 className="font-semibold text-slate-200 text-sm">
              Active Knowledge Base Index ({documents.length})
            </h3>
          </div>
          <span className="text-xs text-slate-400">
            Total Chunks Indexed:{" "}
            {documents.reduce((acc, d) => acc + (d.totalChunks || 0), 0)}
          </span>
        </div>

        {documents.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-sm">
            No documents indexed yet. Upload a PDF or click &ldquo;Load Sample Regulations&rdquo; above to index your first college policy document.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-900/70 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                <tr>
                  <th className="px-6 py-3">Document Title</th>
                  <th className="px-6 py-3">Type</th>
                  <th className="px-6 py-3">Chunks</th>
                  <th className="px-6 py-3">Size</th>
                  <th className="px-6 py-3">Uploaded</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {documents.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-200 flex items-center gap-2.5">
                      <FileText className="w-4 h-4 text-indigo-400 flex-shrink-0" />
                      <span className="truncate max-w-xs">{doc.title || doc.filename}</span>
                    </td>
                    <td className="px-6 py-4 uppercase font-mono text-[10px] text-slate-400">
                      <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700">
                        {doc.fileType}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-indigo-300 font-mono">
                      {doc.totalChunks} chunks
                    </td>
                    <td className="px-6 py-4 text-slate-400">
                      {formatBytes(doc.fileSize)}
                    </td>
                    <td className="px-6 py-4 text-slate-400">
                      {formatDate(doc.uploadedAt)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => handleDelete(doc.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                        title="Delete document & vectors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
