import { existsSync, readdirSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root=path.resolve("Imagens"),sources=readdirSync(root).filter(file=>/\.(png|jpe?g|webp)$/i.test(file)).sort();
if(sources.length<2)throw Error("São necessárias as duas imagens de referência originais em Imagens/.");
const first=path.join(root,sources[0]),second=path.join(root,sources[1]),output=path.join(root,"derived");
await mkdir(output,{recursive:true});
const crops=[
 ["hero-desktop",first,180,0,413,270],["hero-mobile",second,170,0,212,308],
 ["identification",first,593,30,475,240],["self-observation",first,1069,35,467,235],
 ["pillar-biochemistry",first,14,310,183,224],["pillar-biomechanics",first,203,310,203,224],
 ["pillar-psychophysiology",first,411,310,187,224],["pillar-behavior",first,605,310,179,224],
 ["assessment",first,808,310,362,241],["journey",first,1171,310,365,241],
 ["contrast-before",second,698,345,220,238],["contrast-after",second,918,345,222,238],
 ["benefits",first,517,580,322,213],["safety",first,840,580,359,213],
 ["observation-exercise",first,1200,580,336,213],["lead-form",first,0,825,410,199],
 ["faq",first,411,825,384,199],["final-cta",first,796,825,740,199],
] as const;
for(const [id,source,left,top,width,height] of crops){
 const target=path.join(output,`${id}.webp`);
 await sharp(source).extract({left,top,width,height}).webp({quality:90}).toFile(target);
 console.log(`prepared ${target}`);
}