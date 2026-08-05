import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const SIZES: Record<string,string>={"16:10":"1536x960","4:5":"1024x1280","3:2":"1536x1024","4:3":"1536x1152","1:1":"1024x1024","16:9":"1536x864"};
export interface GenerateAgnesImageOptions { prompt:string; aspectRatio:string; style?:string; outputName:string; referenceImage?:string; outputDirectory?:string; model?:string; overwrite?:boolean }
export interface GeneratedAgnesImage { absolutePath:string; publicPath:string; model:string; aspectRatio:string }
export class AgnesApiError extends Error { constructor(message:string,public status?:number,public details?:unknown){super(message);this.name="AgnesApiError"} }

const timeout=120_000;
function key(){const value=process.env.AGNES_API_KEY?.trim();if(!value)throw new AgnesApiError("AGNES_API_KEY nÃƒÆ’Ã‚Â£o definida no ambiente.");return value}
function safeName(value:string){const result=value.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9_/-]+/g,"-").replace(/^-+|-+$/g,"");if(!result||result.includes(".."))throw Error("outputName invÃƒÆ’Ã‚Â¡lido.");return result}
async function reference(value?:string){if(!value||/^https?:\/\//i.test(value)||/^data:image\//i.test(value))return value;const file=path.resolve(value),data=await readFile(file),ext=path.extname(file).toLowerCase(),mime=ext===".png"?"image/png":ext===".webp"?"image/webp":"image/jpeg";return `data:${mime};base64,${data.toString("base64")}`}
function imageIn(value:unknown):string|undefined{if(typeof value==="string"&&(/^data:image\//i.test(value)||/^https?:\/\//i.test(value)))return value;if(Array.isArray(value)){for(const item of value){const found=imageIn(item);if(found)return found}}else if(value&&typeof value==="object"){const record=value as Record<string,unknown>;if(typeof record.b64_json==="string"&&record.b64_json.length>100)return record.b64_json.startsWith("data:image/")?record.b64_json:`data:image/png;base64,${record.b64_json}`;for(const field of ["url","output_url","file_url","result","output","data"]){const found=imageIn(record[field]);if(found)return found}}}
async function persist(source:string,directory:string,name:string,overwrite=false){
 let bytes:Uint8Array,type="image/png";
 if(source.startsWith("data:")){
  const comma=source.indexOf(",");
  if(comma<6)throw new AgnesApiError("Imagem Data URI invÃ¡lida.");
  const header=source.slice(5,comma),payload=source.slice(comma+1);
  type=header.split(";")[0]||type;
  bytes=header.toLowerCase().includes(";base64")?Buffer.from(payload,"base64"):Buffer.from(decodeURIComponent(payload));
 }else{
  const response=await fetch(source,{signal:AbortSignal.timeout(timeout)});
  if(!response.ok)throw new AgnesApiError(`Download falhou: HTTP ${response.status}.`,response.status);
  type=response.headers.get("content-type")??type;bytes=new Uint8Array(await response.arrayBuffer());
 }
 const ext=type.includes("webp")?".webp":type.includes("jpeg")?".jpg":".png",target=path.resolve(directory,`${name}${ext}`);
 await mkdir(path.dirname(target),{recursive:true});
 if(existsSync(target)&&!overwrite)throw Error(`Arquivo jÃ¡ existe: ${target}. Use --overwrite explicitamente.`);
 await writeFile(target,bytes);return target;
}
/** Server-side/build-time only. Never import from a Client Component. */
export async function generateAgnesImage(options:GenerateAgnesImageOptions):Promise<GeneratedAgnesImage>{
 if(!options.prompt.trim())throw Error("prompt ÃƒÆ’Ã‚Â© obrigatÃƒÆ’Ã‚Â³rio.");
 const model=options.model??process.env.AGNES_IMAGE_MODEL??"agnes-image-2.1-flash",outputDirectory=path.resolve(options.outputDirectory??process.env.AGNES_OUTPUT_DIR??"public/images/breathing-lp");
 const payload:Record<string,unknown>={model,prompt:[options.style?.trim(),options.prompt.trim()].filter(Boolean).join("\n\n"),size:SIZES[options.aspectRatio]??options.aspectRatio};
 const input=await reference(options.referenceImage);if(input)payload.extra_body={image:[input],response_format:"url"};
 const base=(process.env.AGNES_API_URL??"https://apihub.agnes-ai.com").replace(/\/$/,"");
 const response=await fetch(`${base}/v1/images/generations`,{method:"POST",headers:{Authorization:`Bearer ${key()}`,"Content-Type":"application/json"},body:JSON.stringify(payload),signal:AbortSignal.timeout(timeout)});
 const raw=await response.text();let data:unknown;try{data=raw?JSON.parse(raw):{}}catch{data={raw:raw.slice(0,240)}}
 if(!response.ok){const error=data as {error?:{message?:string};message?:string};throw new AgnesApiError(error.error?.message??error.message??`Agnes API HTTP ${response.status}.`,response.status,data)}
 const source=imageIn(data);if(!source)throw new AgnesApiError("Resposta da Agnes sem imagem reconhecÃƒÆ’Ã‚Â­vel.",response.status,data);
 const absolutePath=await persist(source,outputDirectory,safeName(options.outputName),options.overwrite),relative=path.relative(path.resolve("public"),absolutePath);
 if(relative.startsWith(".."))throw Error("A imagem precisa ser salva dentro de public/.");
 return{absolutePath,publicPath:`/${relative.split(path.sep).join("/")}`,model,aspectRatio:options.aspectRatio};
}