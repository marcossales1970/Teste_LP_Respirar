import type { Metadata } from "next";
import { Inter, Manrope } from "next/font/google";
import "./globals.css";

const inter=Inter({subsets:["latin"],variable:"--font-body",display:"swap"});
const manrope=Manrope({subsets:["latin"],variable:"--font-display",display:"swap"});

export const metadata:Metadata={
 title:"Avaliação Respiratória Individual | Entenda sua respiração",
 description:"Conheça seu padrão respiratório e receba orientação individualizada, educativa e responsável.",
 openGraph:{title:"Avaliação Respiratória Individual",description:"Entenda como você respira hoje.",type:"website",locale:"pt_BR"},
};

export default function RootLayout({children}:{children:React.ReactNode}){
 return <html lang="pt-BR"><body className={`${inter.variable} ${manrope.variable}`}>{children}</body></html>;
}