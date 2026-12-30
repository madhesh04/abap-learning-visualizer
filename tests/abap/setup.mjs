import {SQLiteDatabaseClient} from "@abaplint/database-sqlite";
export async function setup(abap, schemas, insert) { const c=new SQLiteDatabaseClient(); abap.context.databaseConnections["DEFAULT"]=c; await c.connect(); await c.execute(schemas.sqlite); await c.execute(insert); }
