import Navbar from "@/components/Navbar";
import AdminDocumentManager from "@/components/AdminDocumentManager";

export default function AdminPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#090d16]">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AdminDocumentManager />
      </main>
    </div>
  );
}
