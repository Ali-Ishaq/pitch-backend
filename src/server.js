require("dotenv").config();

const app = require("./app");
const { runMigrations } = require("./db/migrate");

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    const shouldRunMigrations = process.env.RUN_MIGRATIONS_ON_START !== "false";

    if (shouldRunMigrations) {
      await runMigrations();
    }

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

startServer();
