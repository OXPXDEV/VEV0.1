// Legacy names preserve game callers. Supabase exclusively verifies identity.
import {redirect} from 'next/navigation';
import {authClient,returnPath} from '../lib/production/auth';
export type ChatGPTUser={userId:string;displayName:string;email:string;fullName:string|null};
export async function getChatGPTUser():Promise<ChatGPTUser|null>{
 const auth=await authClient();if(!auth)return null;
 const {data:{user},error}=await auth.auth.getUser();if(error||!user?.email)return null;
 const fullName=typeof user.user_metadata?.full_name==='string'?user.user_metadata.full_name:null;
 return {userId:user.id,email:user.email,fullName,displayName:fullName||user.email};
}
export async function requireChatGPTUser(returnTo:string){const user=await getChatGPTUser();if(user)return user;redirect(chatGPTSignInPath(returnTo));}
export const chatGPTSignInPath=(returnTo:string)=>'/login?return_to='+encodeURIComponent(returnPath(returnTo));
export const chatGPTSignOutPath=()=>'/login?logout=1';
