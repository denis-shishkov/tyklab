import {DatabaseSync} from 'node:sqlite';
import {randomBytes,createHmac} from 'node:crypto';

// All debits, including a possible second call to Pro, use one local SQLite transaction.
export function quota(file=':memory:',minute=10,day=100){
 if(![minute,day].every(n=>Number.isSafeInteger(n)&&n>0))throw Error('Invalid quota');
 const db=new DatabaseSync(file);
 db.exec(`CREATE TABLE IF NOT EXISTS keyring (id INTEGER PRIMARY KEY, secret BLOB NOT NULL);
 CREATE TABLE IF NOT EXISTS hits (client TEXT NOT NULL, stamp INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS by_client ON hits(client,stamp);
 CREATE INDEX IF NOT EXISTS by_time ON hits(stamp);`);
 db.prepare('INSERT OR IGNORE INTO keyring VALUES (1,?)').run(randomBytes(32));
 const key=db.prepare('SELECT secret FROM keyring WHERE id=1').get().secret;
 const cleanup=db.prepare('DELETE FROM hits WHERE stamp<=?');
 const record=db.prepare('INSERT INTO hits VALUES (?,?)');
 const window=db.prepare('SELECT COUNT(*) AS n, MIN(stamp) AS first FROM hits WHERE client=? AND stamp>?');
 function take(ip,now=Date.now()){
  const client=createHmac('sha256',key).update(ip).digest('hex');
  db.exec('BEGIN IMMEDIATE');
  try{
   cleanup.run(now-86400000);
   let wait=0;
   for(const [duration,limit] of [[60000,minute],[86400000,day]]){
    const row=window.get(client,now-duration);
    if(row.n>=limit)wait=Math.max(wait,Math.ceil((row.first+duration-now)/1000));
   }
   if(!wait)record.run(client,now);
   db.exec('COMMIT');return wait;
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 const timer=setInterval(()=>cleanup.run(Date.now()-86400000),3600000);
 timer.unref();
 return {take,close(){clearInterval(timer);db.close()}};
}
