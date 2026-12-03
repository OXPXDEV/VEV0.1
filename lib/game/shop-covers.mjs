export const MAX_COVER_BYTES=4*1024*1024;
export function coverFileType(bytes,claimed){
 if(!bytes.length||bytes.length>MAX_COVER_BYTES)throw Error('A capa deve ter no máximo 4 MB.');
 const png=[137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n),jpg=bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
 const webp=String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP';
 const type=png?{mime:'image/png',extension:'png'}:jpg?{mime:'image/jpeg',extension:'jpg'}:webp?{mime:'image/webp',extension:'webp'}:null;
 if(!type||type.mime!==claimed)throw Error('Envie uma imagem PNG, JPG ou WebP válida.');return type;
}
export const coverObjectKey=id=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp)$/.test(id)?`shop-covers/${id}`:null;
