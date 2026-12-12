import {readFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {idsFor} from './service.mjs';

const schema=await readFile(new URL('./schema.sql',import.meta.url),'utf8');
const schemaStatements=sql=>sql.split(';').map(s=>s.trim()).filter(Boolean);
const parse=row=>({root:row.root_id,state:JSON.parse(row.state_json)});
const list='SELECT root_id,state_json FROM tip_custom_event_state ORDER BY root_id';
const scope='SELECT s.root_id,s.state_json FROM tip_custom_event_route r JOIN tip_custom_event_state s ON s.root_id=r.root_id WHERE r.id=?';
const deleteState='DELETE FROM tip_custom_event_state WHERE root_id=?';
const insertState='INSERT INTO tip_custom_event_state(root_id,state_json) VALUES(?,?)';
const updateState='UPDATE tip_custom_event_state SET state_json=? WHERE root_id=?';
const addRoute='INSERT INTO tip_custom_event_route(id,root_id) VALUES(?,?)';
const deleteRoute='DELETE FROM tip_custom_event_route WHERE id=? AND root_id=?';

function writes(before,after){
 const statements=[],remaining=new Map(before.map(doc=>[doc.root,doc]));
 for(const doc of after){
  const {root,state}=doc,prior=remaining.get(root);
  remaining.delete(root);
  const blob=JSON.stringify(state),newIds=idsFor(root,state);
  if(!prior){
   statements.push([insertState,root,blob],...newIds.map(id=>[addRoute,id,root]));
   continue;
  }
  const oldIds=idsFor(root,prior.state);
  if(blob!==JSON.stringify(prior.state))statements.push([updateState,blob,root]);
  for(const id of oldIds)if(!newIds.includes(id))statements.push([deleteRoute,id,root]);
  for(const id of newIds)if(!oldIds.includes(id))statements.push([addRoute,id,root]);
 }
 for(const doc of remaining.values())statements.push([deleteState,doc.root]);
 return statements;
}

export function openCustomEventSQLite(file){
 const db=new DatabaseSync(file);
 db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;');
 db.exec(schema.replaceAll(' ENGINE=InnoDB',''));
 return {
  transaction({id,all,readOnly},work){
   db.exec(readOnly?'BEGIN':'BEGIN IMMEDIATE');
   try{
    const before=(all?db.prepare(list).all():id?db.prepare(scope).all(id):[]).map(parse);
    const {result,docs}=work(before);
    if(docs)for(const [sql,...args] of writes(before,docs))db.prepare(sql).run(...args);
    db.exec('COMMIT');return result;
   }catch(err){db.exec('ROLLBACK');throw err;}
  },
  close:()=>db.close()
 };
}

// Apply only during explicit provisioning. Request handlers never run DDL.
export async function provisionCustomEventMaria(connection){
 for(const statement of schemaStatements(schema))await connection.query(statement);
}
export function openCustomEventMaria(pool){
 return {
  async transaction({id,all,readOnly},work){
   const conn=await pool.getConnection();
   try{
    await conn.beginTransaction();
    const [rows]=all?await conn.execute(list):id?await conn.execute(scope+(readOnly?'':' FOR UPDATE'),[id]):[[]];
    const before=rows.map(parse),{result,docs}=work(before);
    if(docs)for(const [sql,...args] of writes(before,docs))await conn.execute(sql,args);
    await conn.commit();return result;
   }catch(err){await conn.rollback();throw err;}
   finally{conn.release();}
  },
  close:()=>pool.end()
 };
}
