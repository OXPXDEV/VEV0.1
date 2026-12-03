export type Result<T=Record<string,unknown>>={success:boolean;results:T[];meta:{changes:number;last_row_id?:number}};
export interface Statement {
 bind(...values:any[]):Statement;
 first<T=Record<string,unknown>>(column?:string):Promise<T|null>;
 all<T=Record<string,unknown>>():Promise<Result<T>>;
 run():Promise<Result>;
}
export class SQLiteDatabase {
 constructor(filename:string);
 connection:import('node:sqlite').DatabaseSync;
 prepare(sql:string):Statement;
 batch<T=Record<string,unknown>>(statements:Statement[]):Promise<Result<T>[]>;
 close():void;
 backup(destination:string):Promise<void>;
}
export function migrate(db:SQLiteDatabase,directory?:string):void;
