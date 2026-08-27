import pdf from "pdf-parse";

export interface ParsedDocument {
  title: string;
  filename: string;
  fileType: "pdf" | "txt" | "faq";
  pages: { pageNumber: number; text: string }[];
  rawText: string;
}

/**
 * Parses an uploaded file buffer into structured pages with page numbers.
 */
export async function parseUploadedDocument(
  fileBuffer: Buffer,
  filename: string
): Promise<ParsedDocument> {
  const extension = filename.split(".").pop()?.toLowerCase() || "";
  const title = filename.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ");

  if (extension === "pdf") {
    try {
      // pdf-parse provides full text and page count.
      // We can also extract custom page-by-page text if available
      const data = await pdf(fileBuffer);
      const rawText = data.text || "";
      
      // If pdf-parse extracted text contains form feed characters \f (standard page delimiter in pdf-parse)
      const pageTexts = rawText.split("\f").filter((p) => p.trim().length > 0);
      
      const pages = pageTexts.length > 0
        ? pageTexts.map((text, idx) => ({ pageNumber: idx + 1, text: text.trim() }))
        : [{ pageNumber: 1, text: rawText.trim() }];

      return {
        title,
        filename,
        fileType: "pdf",
        pages,
        rawText,
      };
    } catch (err) {
      console.error("PDF Parsing Error:", err);
      throw new Error(`Failed to parse PDF document "${filename}": ${(err as Error).message}`);
    }
  }

  if (extension === "json") {
    try {
      const jsonContent = JSON.parse(fileBuffer.toString("utf-8"));
      let extractedText = "";
      const pages: { pageNumber: number; text: string }[] = [];

      if (Array.isArray(jsonContent)) {
        jsonContent.forEach((faq, index) => {
          const faqText = `Q: ${faq.question || faq.q || ""}\nA: ${faq.answer || faq.a || ""}\nCategory: ${faq.category || "General"}\n`;
          extractedText += faqText + "\n";
          pages.push({ pageNumber: index + 1, text: faqText });
        });
      } else {
        extractedText = JSON.stringify(jsonContent, null, 2);
        pages.push({ pageNumber: 1, text: extractedText });
      }

      return {
        title,
        filename,
        fileType: "faq",
        pages,
        rawText: extractedText,
      };
    } catch (err) {
      throw new Error(`Failed to parse FAQ JSON "${filename}": ${(err as Error).message}`);
    }
  }

  // Default to plain text / markdown
  const rawText = fileBuffer.toString("utf-8");
  return {
    title,
    filename,
    fileType: "txt",
    pages: [{ pageNumber: 1, text: rawText }],
    rawText,
  };
}
