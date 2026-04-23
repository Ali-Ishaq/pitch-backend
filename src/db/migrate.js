require("dotenv").config();

const fs = require("fs/promises");
const path = require("path");
const { Sequelize } = require("sequelize");
const { Umzug, SequelizeStorage } = require("umzug");

function createSequelizeInstance() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not set in environment variables");
  }

  const isLocal = /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL);

  return new Sequelize(process.env.DATABASE_URL, {
    dialect: "postgres",
    logging: false,
    dialectOptions: isLocal
      ? {}
      : {
          ssl: {
            require: true,
            rejectUnauthorized: false,
          },
        },
  });
}

function createMigrator(sequelize) {
  const migrationsGlob = path
    .join(__dirname, "migrations", "*.sql")
    .replace(/\\/g, "/");

  return new Umzug({
    migrations: {
      glob: migrationsGlob,
      resolve: ({ name, path: filePath, context }) => ({
        name,
        up: async () => {
          const sql = await fs.readFile(filePath, "utf8");
          await context.query(sql);
        },
        down: async () => {
          throw new Error(`Down migration not implemented for ${name}`);
        },
      }),
    },
    context: sequelize.getQueryInterface().sequelize,
    storage: new SequelizeStorage({
      sequelize,
      tableName: "SequelizeMeta",
    }),
    logger: console,
  });
}

async function runMigrations() {
  const sequelize = createSequelizeInstance();
  const migrator = createMigrator(sequelize);

  try {
    await sequelize.authenticate();

    const discoveredMigrations = await migrator.migrations();
    if (discoveredMigrations.length === 0) {
      throw new Error(
        "No SQL migrations were discovered. Verify the migrations directory and glob pattern.",
      );
    }

    const appliedMigrations = await migrator.up();
    return appliedMigrations.map((migration) => migration.name);
  } finally {
    await sequelize.close();
  }
}

if (require.main === module) {
  runMigrations()
    .then((migrations) => {
      console.log("Migrations executed successfully");
      if (migrations.length > 0) {
        console.log("Applied migrations:", migrations.join(", "));
      }
      process.exit(0);
    })
    .catch((error) => {
      console.error("Migration execution failed:", error);
      process.exit(1);
    });
}

module.exports = {
  runMigrations,
};
