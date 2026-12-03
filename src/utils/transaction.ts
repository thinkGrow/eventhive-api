import type { PoolClient } from "pg";
import { pool } from "../config/db.js";

// Runs several queries as one unit: either all of them are saved, or none.
// Use the given client (not pool) for every query inside fn.
const withTransaction = async <T>(fn: (client: PoolClient) => Promise<T>): Promise<T> => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export default withTransaction;
