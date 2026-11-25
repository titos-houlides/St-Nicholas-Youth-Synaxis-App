import {createHandler} from './handler.mjs';
Deno.serve(createHandler({
 url:Deno.env.get('SUPABASE_URL'),
 serviceKey:Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
 hashSecret:Deno.env.get('RECORDING_VIEWS_HASH_SECRET'),
 allowedOrigins:(Deno.env.get('RECORDING_VIEWS_ALLOWED_ORIGINS')||'').split(',').map(value=>value.trim()).filter(Boolean)
}));