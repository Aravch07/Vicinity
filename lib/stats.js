const ddl=`CREATE TABLE IF NOT EXISTS vicinity.daily_stats(
 day date NOT NULL, event text NOT NULL, item int NOT NULL,
 hits bigint NOT NULL DEFAULT 1, PRIMARY KEY(day,event,item))`;
const today="(now() AT TIME ZONE 'Asia/Kolkata')::date";
let ready;
async function setup(sql){
 if(!ready)ready=sql(ddl).catch(err=>{ready=null;throw err});
 return ready
}
function owner(identity){
 const email=process.env.VICINITY_OWNER_EMAIL?.trim().toLowerCase();
 return !!email && identity?.provider==='google' && identity.label.toLowerCase()===email
}
async function record(sql,body,res){
 const {event,item}=body;
 if(!(event==='visit'&&item===-1)&&!(['view','save','add','spin','match'].includes(event)&&[0,1,2].includes(item)))return res.status(400).json({error:'Invalid event'});
 await setup(sql);
 await sql(`INSERT INTO vicinity.daily_stats AS d(day,event,item) VALUES(${today},$1,$2)
 ON CONFLICT(day,event,item) DO UPDATE SET hits=d.hits+1`,event,item);
 return res.json({ok:true})
}
async function read(sql,identity,res){
 if(!owner(identity))return res.status(403).json({error:'Owner sign-in required.'});
 await setup(sql);
 return res.json(await sql(`SELECT
 (SELECT count(*) FROM vicinity.users) AS passwords,
 (SELECT count(*) FROM vicinity.identities) AS linked,
 (SELECT count(*) FROM vicinity.sessions WHERE expires>now())+
 (SELECT count(*) FROM vicinity.identity_sessions WHERE expires>now()) AS sessions,
 ${today}::text AS today,
 (SELECT json_agg(json_build_array(day::text,event,item,hits)) FROM vicinity.daily_stats WHERE day>${today}-30) AS activity`))
}
module.exports={owner,read,record,ddl};
