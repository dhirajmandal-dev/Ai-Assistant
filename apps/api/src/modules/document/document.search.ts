import { prisma } from "../../config/prisma.js";
import { generateEmbedding } from "./embedding.js";

type SearchResult = {
    id: string;
    content: string;
    chunkIndex: number;
    documentId: string;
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
    id,
    content,
    "chunkIndex",
    "documentId",
    embedding <=> ${vectorText}::vector AS distance
    FROM "Chunk"
    WHERE embedding IS NOT NULL
    ORDER BY distance ASC
    LIMIT 3`;

    return result
} 