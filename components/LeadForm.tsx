"use client";
import { FormEvent, useState } from "react";

type State="idle"|"sending"|"success"|"error";

export function LeadForm(){
 const [state,setState]=useState<State>("idle");
 const [message,setMessage]=useState("");
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();setState("sending");setMessage("");
  const form=event.currentTarget,data=Object.fromEntries(new FormData(form));
  try{
   const response=await fetch("/api/leads",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
   const result=await response.json();
   if(!response.ok)throw new Error(result.message??"Não foi possível enviar agora.");
   setState("success");form.reset();
  }catch(error){setState("error");setMessage(error instanceof Error?error.message:"Não foi possível enviar agora.");}
 }
 if(state==="success")return <div className="form-success" role="status"><span aria-hidden="true">✓</span><h3>Obrigado pelo interesse.</h3><p>Seus dados foram recebidos e entraremos em contato para explicar como funciona a avaliação e quais são os próximos passos.</p></div>;
 return <form className="lead-form" onSubmit={submit}>
  <label>Nome<input name="name" autoComplete="name" placeholder="Seu nome" required minLength={2}/></label>
  <label>WhatsApp<input name="whatsapp" autoComplete="tel" inputMode="tel" placeholder="(00) 00000-0000" required minLength={10}/></label>
  <label>E-mail<input name="email" autoComplete="email" type="email" placeholder="seuemail@exemplo.com" required/></label>
  <label className="consent"><input name="consent" type="checkbox" value="yes" required/><span>Concordo em receber contato sobre a avaliação respiratória e informações relacionadas ao atendimento.</span></label>
  <button className="button button-primary form-button" disabled={state==="sending"}>{state==="sending"?"Enviando…":"Quero receber as informações"}</button>
  {state==="error"&&<p className="form-error" role="alert">{message}</p>}
  <p className="privacy-note"><span aria-hidden="true">●</span> Seus dados serão utilizados apenas para contato sobre o atendimento.</p>
 </form>;
}