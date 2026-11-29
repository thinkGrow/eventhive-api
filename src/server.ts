import { initDB } from "./config/db";

const main = async () => {
  await initDB();
  console.log("Database connected, tables ready");
};

main().catch((error) => {
  console.error("Failed to start:", error);
  process.exit(1);
});
