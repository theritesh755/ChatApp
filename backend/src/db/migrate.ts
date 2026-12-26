import path from "node:path";
import fs from "node:fs";
import { logger } from "../lib/logger.js";
import { query } from "./db.js";

const migrationDir = path.resolve(process.cwd(), "src", "migrations");

async function runMigrations(){
    logger.info(`Looking for migrations in ${migrationDir}`);

    const files = fs.readdirSync(migrationDir)
        .filter((file) => file.endsWith(".sql"))
        .sort();
        
    if(files.length === 0){
        logger.info("no migrations found!");

        return;
    }

    for(const file of files){
        const fullPath = path.join(migrationDir, file);
        const sql = fs.readFileSync(fullPath, "utf-8");

        logger.info(`Running migrations`);

        await query(sql);
        logger.info(`Fineshed migration`);
    }
}

runMigrations()
    .then(()=>{
        logger.info("All migrations run Succesfully");
        process.exit(0);
    }).catch((err) =>{
        logger.error(`Migration failed ${(err as Error).message}`);
        process.exit(1);
    });

    