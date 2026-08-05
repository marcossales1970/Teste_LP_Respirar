import { existsSync, readFileSync, readdirSync } from "node:fs";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { generateAgnesImage } from "../lib/agnes";
import { imagePrompts } from "../content/image-prompts";

function loadEnv(){for(const file of [".env.local",".env"]){if(!existsSync(file))continue;for(const raw of readFileSync(file,"utf8").split(/\r?\n/)){const line=raw.trim(),index=line.indexOf("=");if(!line||line.startsWith("#")||index<1)continue;const name=line.slice(0,index).trim(),value=line.slice(index+1).trim().replace(/^(['"])(.*)\1$/,"$2");if(!process.env[name])process.env[name]=value}}}
function args(){const options:{only?:string;overwrite:boolean;dryRun:boolean;reference?:string}={overwrite:false,dryRun:false};for(let i=2;i<process.argv.length;i++){if(process.argv[i]==="--overwrite")options.overwrite=true;else if(process.argv[i]==="--dry-run")options.dryRun=true;else if(process.argv[i]==="--only")options.only=process.argv[++i];else if(process.argv[i]==="--reference")options.reference=process.argv[++i]}return options}
const dimensions:Record<string,{width:number;height:number}>={"16:10":{width:1536,height:960},"4:5":{width:1024,height:1280},"3:2":{width:1536,height:1024},"4:3":{width:1440,height:1080},"1:1":{width:1024,height:1024},"16:9":{width:1536,height:864}};

loadEnv();
const options=args(),selected=options.only?imagePrompts.filter(item=>item.id===options.only):imagePrompts;
if(!selected.length)throw Error(`Asset desconhecido: ${options.only}`);
const outputRoot=path.resolve(process.env.AGNES_OUTPUT_DIR??"public/images/breathing-lp"),rawRoot=path.join(outputRoot,".raw"),manifestPath=path.join(outputRoot,"manifest.json");
const referenceDir=path.resolve("Imagens"),localReferences=existsSync(referenceDir)?readdirSync(referenceDir).filter(file=>/\.(png|jpe?g|webp)$/i.test(file)).sort().map(file=>path.join(referenceDir,file)):[];
await mkdir(outputRoot,{recursive:true});
const previous=existsSync(manifestPath)?JSON.parse(await readFile(manifestPath,"utf8")):{version:1,images:[]};
const records=new Map<string,unknown>((previous.images??[]).map((item:{id:string})=>[item.id,item]));
const errors:{id:string;message:string}[]=[];
let contrastReference:string|undefined;

for(const item of selected){
 const destination=path.join(outputRoot,`${item.outputName}.webp`);
 if(existsSync(destination)&&!options.overwrite){console.log(`skip ${item.id}: arquivo existente`);continue}
 if(options.dryRun){console.log(`dry-run ${item.id} (${item.aspectRatio}) -> ${destination}`);continue}
 try{
  console.log(`generating ${item.id}...`);
  const referenceAlias:Record<string,string>={"pillar-biomechanics":"pillar-behavior","pillar-psychophysiology":"pillar-biochemistry"};
  const sectionReference=path.join(referenceDir,"derived",`${referenceAlias[item.id]??item.id}.webp`);
  const campaignReference=existsSync(sectionReference)?sectionReference:(item.kind==="abstract"?localReferences[0]??localReferences[1]:localReferences[1]??localReferences[0]);
  const referenceImage=item.id==="contrast-after"?contrastReference??options.reference??campaignReference??process.env.AGNES_STYLE_REFERENCE:options.reference??campaignReference??process.env.AGNES_STYLE_REFERENCE;
  const raw=await generateAgnesImage({prompt:item.prompt,aspectRatio:item.aspectRatio,outputName:item.id,outputDirectory:rawRoot,referenceImage,overwrite:true});
  const size=dimensions[item.aspectRatio];
  await mkdir(path.dirname(destination),{recursive:true});
  await sharp(raw.absolutePath).resize({...size,fit:"cover",withoutEnlargement:true}).webp({quality:84,effort:5}).toFile(destination);
  await unlink(raw.absolutePath);
  if(item.id==="contrast-before")contrastReference=destination;
  const metadata=await sharp(destination).metadata(),stat=await import("node:fs/promises").then(fs=>fs.stat(destination));
  records.set(item.id,{id:item.id,src:`/${path.relative(path.resolve("public"),destination).split(path.sep).join("/")}`,alt:item.alt,aspectRatio:item.aspectRatio,width:metadata.width,height:metadata.height,bytes:stat.size,model:raw.model,generatedAt:new Date().toISOString(),referenceGroup:item.referenceGroup??null});
  console.log(`saved ${destination}`);
 }catch(error){const message=error instanceof Error?error.message:String(error);errors.push({id:item.id,message});console.error(`failed ${item.id}: ${message}`)}
}
if(!options.dryRun)await writeFile(manifestPath,JSON.stringify({version:1,generatedAt:new Date().toISOString(),images:[...records.values()],errors},null,2)+"\n","utf8");
if(errors.length)process.exitCode=1;