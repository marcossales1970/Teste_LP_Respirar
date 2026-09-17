import type { Metadata } from "next";
import "./globals.css";
import "./production-desktop.css";

export const metadata:Metadata={
 title:"Avaliação Respiratória Individual | Entenda sua respiração",
 description:"Conheça seu padrão respiratório e receba orientação individualizada, educativa e responsável.",
 openGraph:{title:"Avaliação Respiratória Individual",description:"Entenda como você respira hoje.",type:"website",locale:"pt_BR"},
};

export default function RootLayout({children}:{children:React.ReactNode}){
 return <html lang="pt-BR"><body>{children}</body></html>;
}
