import Navbar from "@/components/Navbar";
import ChatInterface from "@/components/ChatInterface";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col bg-[#090d16]">
      <Navbar />
      <main className="flex-1 w-full">
        <ChatInterface />
      </main>
    </div>
  );
}
