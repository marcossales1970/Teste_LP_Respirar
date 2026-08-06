import Link from "next/link";
import Image from "next/image";
import { EditorialImage } from "../components/EditorialImage";
import { LeadForm } from "../components/LeadForm";

const imageRoot = "/images/breathing-lp";

const symptoms = [
  "necessidade frequente de respirar fundo ou suspirar",
  "respiração curta, acelerada ou frequente pela boca",
  "tensão no pescoço, nos ombros ou no tórax",
  "mudanças no ritmo respiratório em momentos de estresse",
  "desconforto ou recuperação lenta após exercícios",
  "sensação de que a respiração não encaixa",
];

const observations = [
  "via, ritmo, frequência e profundidade da respiração",
  "movimento do tórax, abdômen e costelas",
  "uso excessivo de pescoço e ombros",
  "influência da postura, fala e concentração",
  "resposta ao movimento e ao exercício",
  "situações que aumentam o desconforto",
];

const benefits = [
  "reconhecer quando seu padrão muda",
  "identificar hábitos e gatilhos",
  "perceber tensões desnecessárias",
  "entender a relação entre postura e respiração",
  "aplicar estratégias adequadas no dia a dia",
  "desenvolver mais consciência e autonomia",
];

const faqs = [
  ["Preciso ter algum problema respiratório?", "Não. A avaliação também pode ser procurada por quem deseja compreender melhor o próprio padrão respiratório."],
  ["O atendimento é presencial ou on-line?", "As duas modalidades estão disponíveis. Ao solicitar informações, você pode indicar qual formato prefere."],
  ["Vou aprender exercícios de respiração?", "Dependendo do que for observado, podem ser indicadas práticas individualizadas de consciência e reeducação respiratória."],
  ["É um tratamento médico?", "Não. O atendimento tem caráter complementar e não substitui diagnóstico ou acompanhamento médico."],
  ["Quanto tempo dura o processo?", "A duração depende do que for identificado na avaliação inicial e dos seus objetivos."],
  ["Tenho falta de ar. Posso fazer?", "A falta de ar pode ter diferentes causas. Conforme o sintoma e o histórico, poderá ser recomendada avaliação médica antes ou paralelamente ao trabalho respiratório."],
];

const processSteps = [
  ["01", "Entendemos como você respira hoje", "Conversamos sobre rotina, hábitos, percepções e situações em que sua respiração muda."],
  ["02", "Observamos seu padrão", "Analisamos ritmo, mecânica, postura, via respiratória e resposta ao movimento."],
  ["03", "Construímos seu mapa respiratório", "Você entende de forma simples o que foi observado e quais pontos merecem atenção."],
  ["04", "Definimos estratégias iniciais", "Quando indicado, você aprende práticas individualizadas para levar ao cotidiano."],
];

function CTA({ label = "Quero entender minha respiração", compact = false }: { label?: string; compact?: boolean }) {
  return <a className={`button button-primary${compact ? " button-small" : ""}`} href="#contato">{label}<span aria-hidden="true">→</span></a>;
}

function SectionAction({ label = "Solicitar informações" }: { label?: string }) {
  return <div className="section-action"><CTA label={label} compact /><small>Presencial e on-line</small></div>;
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="eyebrow">{children}</p>;
}

function CheckList({ items }: { items: string[] }) {
  return <ul className="check-list">{items.map((item) => <li key={item}><span aria-hidden="true">✓</span>{item}</li>)}</ul>;
}

export default function Home() {
  return <main>
    <header className="site-header">
      <a className="brand brand-image-link" href="#inicio" aria-label="Método 3R — início"><Image className="brand-logo" src="/images/brand-method-3r.png" alt="Método 3R — Respirar, Reeducar, Restaurar" width={663} height={583} priority /></a>
      <nav aria-label="Navegação principal"><a href="#avaliacao">Avaliação</a><a href="#como-funciona">Como funciona</a><a href="#profissional">Profissional</a><a href="#faq">Dúvidas</a></nav>
      <a className="button button-compact" href="#contato">Solicitar informações</a>
    </header>

    <section className="hero" id="inicio">
      <div className="hero-copy">
        <Eyebrow>Avaliação respiratória individual</Eyebrow>
        <h1>Sua respiração acontece automaticamente. <em>Mas você sabe como está respirando?</em></h1>
        <p className="lead">Conheça seu padrão respiratório, identifique hábitos que podem interferir no seu conforto e descubra estratégias individualizadas para respirar de forma mais funcional.</p>
        <div className="hero-features"><span>Atendimento individual</span><span>Presencial e on-line</span><span>Orientação prática</span></div>
        <CTA /><p className="microcopy">Leva menos de 1 minuto para solicitar informações.</p>
      </div>
      <picture className="hero-media"><source media="(max-width: 700px)" srcSet={`${imageRoot}/hero-mobile.webp`} /><EditorialImage src={`${imageRoot}/hero.webp`} alt="Pessoa em ambiente iluminado observando naturalmente sua respiração." aspectRatio="16 / 10" priority sizes="(max-width: 900px) 100vw, 48vw" /></picture>
    </section>

    <section className="section identification" id="identificacao">
      <div className="section-grid">
        <div><Eyebrow>Reconhecer para compreender</Eyebrow><h2>Talvez você já tenha percebido sinais sem relacioná-los à respiração</h2><p className="section-intro">Sem tentar mudar nada, observe como você respira agora. Alguns hábitos comuns podem passar despercebidos:</p><CheckList items={symptoms} /><div className="callout"><p>Essas sensações podem ter diferentes causas. O primeiro passo não é tentar corrigir sozinho, mas entender <strong>como você respira hoje</strong>.</p></div><SectionAction label="Quero observar meu padrão" /></div>
        <EditorialImage src={`${imageRoot}/self-observation.webp`} alt="Mãos apoiadas suavemente nas costelas durante a observação da respiração." aspectRatio="4 / 3" />
      </div>
    </section>

    <section className="section pillars" id="pilares">
      <div className="section-heading centered"><Eyebrow>Uma abordagem completa</Eyebrow><h2>Respirar bem não significa simplesmente respirar mais fundo</h2><p>O atendimento começa observando como bioquímica, mecânica corporal, estado psicofisiológico e comportamento se relacionam no seu padrão.</p></div>
      <div className="pillar-grid">
        <article><EditorialImage src={`${imageRoot}/pillars/biochemistry.webp`} alt="Representação do aspecto bioquímico da respiração." aspectRatio="1 / 1" /><span>01</span><h3>Bioquímica</h3><p>Ritmo, volume respiratório e respostas relacionadas à ventilação.</p></article>
        <article><EditorialImage src={`${imageRoot}/pillars/biomechanics.webp`} alt="Representação do movimento corporal durante a respiração." aspectRatio="1 / 1" /><span>02</span><h3>Biomecânica</h3><p>Diafragma, tórax, costelas, postura e musculatura acessória.</p></article>
        <article><EditorialImage src={`${imageRoot}/pillars/psychophysiology.webp`} alt="Pessoa em momento de percepção e tranquilidade." aspectRatio="1 / 1" /><span>03</span><h3>Psicofisiologia</h3><p>Tensão, alerta, estresse, concentração e relaxamento.</p></article>
        <article><EditorialImage src={`${imageRoot}/pillars/behavior.webp`} alt="Pessoa realizando atividade cotidiana." aspectRatio="1 / 1" /><span>04</span><h3>Comportamento</h3><p>Hábitos e situações que fazem padrões se repetirem automaticamente.</p></article>
      </div>
      <div className="center-action"><SectionAction label="Conhecer a abordagem" /></div>
    </section>

    <section className="section assessment" id="avaliacao">
      <div className="section-grid">
        <div><Eyebrow>Avaliação individual</Eyebrow><h2>Um olhar organizado sobre a sua respiração</h2><p className="section-intro">Cada pessoa apresenta um padrão diferente. Durante a avaliação, podemos observar:</p><CheckList items={observations} /><p className="assessment-summary">O objetivo é transformar algo automático em algo que possa ser <strong>observado, compreendido e trabalhado individualmente</strong>.</p><SectionAction label="Agendar minha avaliação" /></div>
        <EditorialImage src={`${imageRoot}/assessment.webp`} alt="Profissional conversa com cliente em ambiente claro e acolhedor." aspectRatio="16 / 9" />
      </div>
    </section>

    <section className="section journey" id="como-funciona">
      <div className="section-heading centered"><Eyebrow>Como funciona</Eyebrow><h2>Uma jornada clara, do entendimento à prática</h2></div>
      <div className="journey-layout"><EditorialImage src={`${imageRoot}/journey.webp`} alt="Atendimento individual de avaliação respiratória." aspectRatio="4 / 3" className="journey-image" /><ol className="steps">{processSteps.map(([number, title, text]) => <li key={number}><span>{number}</span><div><h3>{title}</h3><p>{text}</p></div></li>)}</ol></div>
      <div className="center-action"><SectionAction label="Entender os próximos passos" /></div>
    </section>

    <section className="section professional" id="profissional">
      <div className="section-grid reverse">
        <EditorialImage src={`${imageRoot}/benefits.webp`} alt="Pessoa caminhando confortavelmente em ambiente urbano com natureza." aspectRatio="3 / 2" />
        <div><Eyebrow>Quem conduz o processo</Eyebrow><h2>Cássia Saito</h2><p className="professional-role">Profª de Yoga Especialista em Respiração</p><p>O atendimento é conduzido de forma individualizada, educativa e responsável, respeitando sua história, suas percepções e os limites de uma abordagem complementar.</p><div className="modality-grid"><article><span aria-hidden="true">●</span><h3>Presencial</h3><p>Contato direto para observação e orientação individual.</p></article><article><span aria-hidden="true">◌</span><h3>On-line</h3><p>Acompanhamento acessível de onde você estiver.</p></article></div><h3>O processo busca ajudar você a:</h3><CheckList items={benefits} /><SectionAction label="Falar com Cássia" /></div>
      </div>
    </section>

    <section className="section safety">
      <div className="section-grid">
        <div><Eyebrow>Responsabilidade e limites</Eyebrow><h2>Nem todo desconforto respiratório é causado pela forma de respirar</h2><p>Falta de ar, cansaço e outros desconfortos podem ter diferentes causas. Um trabalho responsável precisa reconhecer seus limites.</p><div className="safety-steps"><article><span>01</span><h3>Avaliar</h3><p>Entender o padrão respiratório atual.</p></article><article><span>02</span><h3>Diferenciar</h3><p>Reconhecer queixas que pedem investigação.</p></article><article><span>03</span><h3>Encaminhar</h3><p>Orientar outro profissional quando necessário.</p></article></div><p className="disclaimer">A reeducação respiratória tem caráter complementar e não substitui diagnóstico ou tratamento médico.</p><SectionAction label="Tirar uma dúvida" /></div>
        <EditorialImage src={`${imageRoot}/safety.webp`} alt="Profissional escuta cliente em uma conversa clara e respeitosa." aspectRatio="3 / 2" />
      </div>
    </section>

    <section className="section contact" id="contato">
      <EditorialImage src={`${imageRoot}/lead-form.webp`} alt="Ambiente tranquilo para atendimento individual." aspectRatio="4 / 5" className="contact-image" />
      <div className="contact-panel"><Eyebrow>Solicite informações</Eyebrow><h2>Quer entender melhor sua respiração?</h2><p>Deixe seu contato para conversar com Cássia sobre a avaliação e escolher entre atendimento presencial ou on-line.</p><LeadForm /><div className="contact-divider"><span>ou</span></div><a href="https://wa.me/5511984390516?text=Ol%C3%A1%2C%20vim%20pelo%20site" target="_blank" rel="noopener noreferrer" className="whatsapp-button"><span aria-hidden="true">●</span>Fale conosco no WhatsApp</a></div>
    </section>

    <section className="section faq" id="faq">
      <div className="faq-grid"><div><Eyebrow>Clareza para decidir</Eyebrow><h2>Dúvidas frequentes</h2><EditorialImage src={`${imageRoot}/faq.webp`} alt="Pessoa em ambiente tranquilo refletindo sobre sua respiração." aspectRatio="16 / 9" /><SectionAction label="Quero conversar" /></div><div className="accordion">{faqs.map(([question, answer], index) => <details key={question} open={index === 0}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</div></div>
    </section>

    <section className="final-cta">
      <EditorialImage src={`${imageRoot}/final-cta.webp`} alt="Pessoa próxima à luz natural em momento tranquilo de autoconsciência." aspectRatio="16 / 9" className="final-image" />
      <div className="final-overlay"><Eyebrow>O primeiro passo é perceber</Eyebrow><h2>Talvez seja hora de entender melhor sua respiração</h2><p>Conheça seu padrão atual e descubra quais estratégias podem fazer sentido para você.</p><CTA label="Solicitar informações" /><small>Atendimento presencial e on-line com Cássia Saito.</small></div>
    </section>

    <footer><div><a className="brand footer-brand brand-image-link" href="#inicio" aria-label="Método 3R — início"><Image className="brand-logo footer-logo" src="/images/brand-method-3r.png" alt="Método 3R — Respirar, Reeducar, Restaurar" width={663} height={583} /></a><p>Cássia Saito · Profª de Yoga Especialista em Respiração</p></div><div className="footer-links"><Link href="/politica-de-privacidade">Política de Privacidade</Link><Link href="/termos-de-uso">Termos de Uso</Link><a href="#contato">Contato</a></div><p className="footer-notice"><strong>Aviso:</strong> Este serviço não substitui avaliação, diagnóstico ou tratamento médico.</p><p className="copyright">© {new Date().getFullYear()} Avaliação e Reeducação Respiratória.</p></footer>

    <a className="mobile-sticky-cta" href="#contato">Solicitar informações <span aria-hidden="true">→</span></a>
  </main>;
}
