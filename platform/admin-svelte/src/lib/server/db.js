import { Client } from 'pg';
export async function withDb(binding,fn){
  if(!binding?.connectionString)throw new Error('PostgreSQL connection is not configured');
  const client=new Client({connectionString:binding.connectionString,connectionTimeoutMillis:10000,statement_timeout:10000});
  try{await client.connect();return await fn(client);}finally{await client.end();}
}
