import { Pool } from "pg";

const isProduction = process.env.NODE_ENV === "production";

const pool = new Pool({
  connectionString: process.env.POSTGRES_URL,
  ssl: isProduction ? { rejectUnauthorized: true } : { rejectUnauthorized: false },
});

export { pool };
