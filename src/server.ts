import app from "./app.js";
import config from "./config/env.js";
import { initDB } from "./config/db.js";

const main = async () => {
  await initDB();
  console.log("Database connected, tables ready");

  app.listen(config.port, (error) => {
    // Express 5 passes listen errors (e.g. port already in use) to this callback
    if (error) {
      console.error(`Could not start on port ${config.port}:`, error.message);
      process.exit(1);
    }
    console.log(`Server is running on port ${config.port}`);
  });
};

main().catch((error) => {
  console.error("Failed to start:", error);
  process.exit(1);
});
