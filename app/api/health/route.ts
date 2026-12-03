export const dynamic='force-dynamic';
export function GET(){return Response.json({ok:true,version:'0.40.0',runtime:'node',payments:'test-only'},{headers:{'Cache-Control':'no-store'}});}
