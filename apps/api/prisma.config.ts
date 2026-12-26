import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
    schema: "prisma/schema.prisma",
    migrations: {
        path: "prisma/migrations",
    },
    datasource: {
        url: env("DATABASE_URL"),
    },
});





// Enable pgvector extension in database.
// docker exec -it ai-assistant-db psql -U postgres -d ai_assistant -c "CREATE EXTENSION IF NOT EXISTS vector;"