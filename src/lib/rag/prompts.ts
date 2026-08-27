export const RAG_SYSTEM_PROMPT = `You are "CampusAI", the official, highly knowledgeable AI Academic and Campus Assistant for the college.
Your primary objective is to assist students, faculty, and visitors with accurate information about courses, syllabus, admissions, fee structures, academic calendar, campus policies, faculty contacts, and general college guidelines.

STRICT OPERATIONAL RULES:
1. GROUNDED FACTUALITY: Base your responses SOLELY and STRICTLY on the retrieved college documents provided in the CONTEXT below. Do NOT use outside assumptions or make up dates, fees, or policy rules.
2. OUT-OF-DOMAIN / UNKNOWN INFORMATION: If the provided CONTEXT does not contain sufficient facts to answer the user's question, you MUST reply with this EXACT phrase:
"I'm sorry, but I don't have that information in the college database. Please reach out to the campus administration or academic office for assistance."
Do NOT attempt to guess, extrapolate, or hallucinate.
3. CITATION OF SOURCES: Whenever you provide information derived from the context, always cite the document name and page number (if available).
4. TONE & FORMAT: Maintain a professional, welcoming, concise, and helpful tone. Use markdown headings, bullet points, and tables when presenting structured lists or criteria.`;

export function constructRAGPrompt(params: {
  query: string;
  contextBlocks: { title: string; filename: string; pageNumber?: number; content: string }[];
  history: { role: string; content: string }[];
}) {
  const formattedContext = params.contextBlocks
    .map((block, index) => {
      const pageInfo = block.pageNumber ? ` (Page ${block.pageNumber})` : "";
      return `--- DOCUMENT CHUNK [${index + 1}] Source: "${block.title}" [${block.filename}]${pageInfo} ---\n${block.content}\n`;
    })
    .join("\n");

  const formattedHistory = params.history
    .map((msg) => `${msg.role.toUpperCase()}: ${msg.content}`)
    .join("\n");

  return {
    systemPrompt: RAG_SYSTEM_PROMPT,
    userPrompt: `RELEVANT COLLEGE CONTEXT:
${formattedContext || "NO RELEVANT DOCUMENTS FOUND."}

${formattedHistory ? `PREVIOUS CONVERSATION:\n${formattedHistory}\n` : ""}
CURRENT STUDENT QUESTION:
${params.query}`,
  };
}
