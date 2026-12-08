const maxBytes=14000;
const encode=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const decode=value=>Uint8Array.from(atob(value.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
export async function packSeries(value){
 const input=new TextEncoder().encode(JSON.stringify(value));
 if(typeof CompressionStream==='function'){
  const compressed=new Blob([input]).stream().pipeThrough(new CompressionStream('gzip'));
  return 'gz='+encode(new Uint8Array(await new Response(compressed).arrayBuffer()));
 }
 return 'setup='+encode(input);
}
export async function unpackSeries(hash){
 if(!hash||hash.length>maxBytes*2)return null;
 const match=/^#(gz|setup)=([A-Za-z0-9_-]+)$/.exec(hash);
 if(!match)return null;
 const input=decode(match[2]);
 if(match[1]==='setup')return JSON.parse(new TextDecoder().decode(input));
 const reader=new Blob([input]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
 const decoder=new TextDecoder();let total=0,output='';
 try{
  while(true){const {value,done}=await reader.read();if(done)break;
   total+=value.byteLength;if(total>maxBytes){await reader.cancel();return null;}
   output+=decoder.decode(value,{stream:true});}
  return JSON.parse(output+decoder.decode());
 }finally{reader.releaseLock();}
}
