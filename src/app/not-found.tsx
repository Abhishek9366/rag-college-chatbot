import Link from "next/link";
import { GraduationCap, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#090d16] text-white">
      <div className="max-w-md text-center glass-panel p-8 rounded-3xl border border-slate-800">
        <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
          <GraduationCap className="w-8 h-8" />
        </div>
        <h2 className="text-3xl font-bold mb-2">404 - Page Not Found</h2>
        <p className="text-sm text-slate-400 mb-6">
          The page or academic resource you are looking for does not exist.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to CampusAI Chat
        </Link>
      </div>
    </div>
  );
}
