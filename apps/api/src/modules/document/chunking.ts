export const chunkText = (
  text: string,
  chunkSize = 800,
  overlap = 100
): string[] => {
  const cleanText = text.replace(/\s+/g, " ").trim();
  const chunks: string[] = [];

  let start = 0;
  while (start < cleanText.length) {
    let end = start + chunkSize;

    if (end < cleanText.length) {
      const lastSpace = cleanText.lastIndexOf(" ", end);
      if (lastSpace > start) {
        end = lastSpace;
      }
    }

    const chunk = cleanText.slice(start, end).trim();
    if (chunk) {
      chunks.push(chunk);
    }

    if (end >= cleanText.length) break;
    start = end - overlap;
  }

  return chunks;
};