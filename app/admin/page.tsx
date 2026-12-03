import AccessDenied from '../components/AccessDenied';
import {requireChatGPTUser} from '../chatgpt-auth';
import {isAdminUser} from '../../lib/game/admin-access';
import AdminPanel from '../components/AdminPanel';
export const dynamic='force-dynamic';
export default async function AdminPage(){const user=await requireChatGPTUser('/admin');if(!isAdminUser(user.userId))return <AccessDenied/>;return <AdminPanel actor={user.userId}/>;}
