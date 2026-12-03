import {returnPath} from '../../lib/production/auth';
import LoginScreen from '../components/LoginScreen';
export const dynamic='force-dynamic';
export default async function Login({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}){const query=await searchParams;return <LoginScreen query={query} ready={!!process.env.NEXT_PUBLIC_SUPABASE_URL&&!!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY} returnTo={returnPath(query.return_to)}/>;}
