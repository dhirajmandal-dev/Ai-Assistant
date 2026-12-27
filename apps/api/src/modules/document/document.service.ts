import { extractText, getDocumentProxy } from "unpdf";
import { prisma } from "../../config/prisma.js";
import { chunkText } from "./chunking.js";
import { generateEmbedding } from "./embedding.js";

export const processPdfUpload = async (
  fileBuffer: Buffer,
  fileName: string
) => {
  const pdf = await getDocumentProxy(new Uint8Array(fileBuffer));
  const { text } = await extractText(pdf, { mergePages: true });

  if (!text || text.trim().length < 50) {
    throw new Error("PDF has no readable text");
  }

  const chunks = chunkText(text);

  const document = await prisma.document.create({
    data: {
      title: fileName,
      chunks: {
        create: chunks.map((content, index) => ({
          content,
          chunkIndex: index,
        })),
      },
    },
    include: {
      chunks: { select: { id: true, content: true } },
      _count: { select: { chunks: true } },
    },
  });

  for (const chunk of document.chunks) {
    const embedding = await generateEmbedding(chunk.content)
    const vectorText = `[${embedding.join(",")}]`

    await prisma.$executeRaw`
    UPDATE "Chunk"
    SET embedding = ${vectorText}::vector 
    WHERE id = ${chunk.id}`
  }

  return {
    id: document.id,
    title: document.title,
    totalChunks: document._count.chunks,
    totalCharacters: text.length,
  };
};