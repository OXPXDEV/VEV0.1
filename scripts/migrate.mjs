import {SQLiteDatabase,migrate} from '../lib/production/sqlite.mjs';
const db=new SQLiteDatabase(process.env.DATABASE_PATH||'./data/veio-eterno.sqlite');
try{migrate(db);console.log('Migrations aplicadas. Nenhum save foi importado ou removido.');}finally{db.close();}
