import {env} from '../production/runtime';
import {adminAllowed} from './admin-actions.mjs';
export const isAdminUser=(id:string)=>adminAllowed(id,(env as unknown as {ADMIN_USER_IDS?:string}).ADMIN_USER_IDS);
