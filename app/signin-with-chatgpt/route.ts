import {redirect} from 'next/navigation';
import {returnPath} from '../../lib/production/auth';
export async function GET(request:Request){redirect(`/login?return_to=${encodeURIComponent(returnPath(new URL(request.url).searchParams.get('return_to')))}`);}
