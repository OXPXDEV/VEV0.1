export function sameOrigin(origin,url){
 const expected=process.env.APP_ORIGIN?new URL(process.env.APP_ORIGIN).origin:new URL(url).origin;
 return !!origin&&origin===expected;
}
