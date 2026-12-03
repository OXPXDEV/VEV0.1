import {DatabaseSync, backup} from 'node:sqlite';
import {mkdirSync, readFileSync, readdirSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {createHash} from 'node:crypto';

// Preserves the D1 call contract used by the game, including atomic batch guards.
export class SQLiteDatabase {
 constructor(filename){
  if(filename!==':memory:')mkdirSync(dirname(resolve(filename)),{recursive:true});
  this.connection=new DatabaseSync(filename);
  this.connection.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;');
 }
 prepare(sql){return new SQLiteStatement(this,sql);}
 async batch(statements){
  this.connection.exec('BEGIN IMMEDIATE');
  try{const results=statements.map(statement=>{if(statement.db!==this)throw Error('Mixed database batch');return statement.execute();});this.connection.exec('COMMIT');return results;}
  catch(error){this.connection.exec('ROLLBACK');throw error;}
 }
 close(){this.connection.close();}
 async backup(destination){await backup(this.connection,destination);}
}
class SQLiteStatement {
 constructor(db,sql,values=[]){this.db=db;this.sql=sql;this.values=values;}
 bind(...values){return new SQLiteStatement(this.db,this.sql,values);}
 execute(){
  const stmt=this.db.connection.prepare(this.sql);
  if(stmt.columns().length)return {success:true,results:stmt.all(...this.values),meta:{changes:0}};
  const result=stmt.run(...this.values);
  return {success:true,results:[],meta:{changes:Number(result.changes),last_row_id:Number(result.lastInsertRowid)}};
 }
 async first(column){const row=this.db.connection.prepare(this.sql).get(...this.values);return column?row?.[column]??null:row??null;}
 async all(){return this.execute();}
 async run(){return this.execute();}
}
export function migrate(db,directory=resolve(process.cwd(),'drizzle')){
 db.connection.exec('CREATE TABLE IF NOT EXISTS production_migrations(name TEXT PRIMARY KEY,sha256 TEXT NOT NULL,applied_at INTEGER NOT NULL)');
 for(const name of readdirSync(directory).filter(x=>/^\d+.*\.sql$/.test(x)).sort()){
  const sql=readFileSync(resolve(directory,name),'utf8'),hash=createHash('sha256').update(sql).digest('hex');
  const prior=db.connection.prepare('SELECT sha256 FROM production_migrations WHERE name=?').get(name);
  if(prior){if(prior.sha256!==hash)throw Error(`Migration changed after application: ${name}`);continue;}
  db.connection.exec('BEGIN IMMEDIATE');
  try{db.connection.exec(sql);db.connection.prepare('INSERT INTO production_migrations VALUES(?,?,?)').run(name,hash,Date.now());db.connection.exec('COMMIT');}
  catch(error){db.connection.exec('ROLLBACK');throw error;}
 }
}
