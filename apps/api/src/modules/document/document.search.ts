import { prisma } from "../../config/prisma.js";
import { generateEmbedding } from "./embedding.js";

type SearchResult = {
    id: string;
    content: string;
    chunkIndex: number;
    documentId: string;
    title: string;
    distance: number
}

export const searchSimilarChunks = async (question: string) => {
    const questionEmbedding = await generateEmbedding(
        question,
        "RETRIEVAL_QUERY"
    )

    const vectorText = `[${questionEmbedding.join(",")}]`

    const result = await prisma.$queryRaw<SearchResult[]>`
    SELECT
    c.id,
    c.content,
    c."chunkIndex",
    c."documentId",
    d.title,
    c.embedding <=> ${vectorText}::vector AS distance
    FROM "Chunk" c
    JOIN "Document" d ON d.id = c."documentId"
    WHERE c.embedding IS NOT NULL
    ORDER BY distance ASC
    LIMIT 3`;

    return result
} 