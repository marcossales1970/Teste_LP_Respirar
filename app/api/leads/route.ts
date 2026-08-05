import { NextResponse } from "next/server";

const email=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export async function POST(request:Request){
 try{
  const body=await request.json();
  const name=String(body.name??"").trim(),whatsapp=String(body.whatsapp??"").replace(/\D/g,""),mail=String(body.email??"").trim();
  if(name.length<2||whatsapp.length<10||!email.test(mail)||body.consent!=="yes")return NextResponse.json({message:"Revise os campos e confirme o consentimento."},{status:400});
  const webhook=process.env.LEAD_WEBHOOK_URL;
  if(!webhook)return NextResponse.json({message:"O canal de contato ainda está sendo configurado. Tente novamente em breve."},{status:503});
  const response=await fetch(webhook,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,whatsapp,email:mail,source:"LP Respirar",createdAt:new Date().toISOString()}),signal:AbortSignal.timeout(10000)});
  if(!response.ok)throw new Error("Webhook recusou o envio");
  return NextResponse.json({ok:true});
 }catch(error){console.error("Lead submission failed",error instanceof Error?error.message:error);return NextResponse.json({message:"Não foi possível enviar agora. Tente novamente mais tarde."},{status:500});}
}