import Link from "next/link";
import { EditorialImage } from "../components/EditorialImage";
import { LeadForm } from "../components/LeadForm";

const imageRoot="/images/breathing-lp";
const symptoms=["necessidade frequente de respirar fundo","suspiros recorrentes ao longo do dia","respiração curta ou acelerada","respiração frequente pela boca","tensão no pescoço, ombros ou tórax","dificuldade de relaxar a respiração","mudança no ritmo respiratório em momentos de estresse","desconforto para respirar durante exercícios","dificuldade de recuperar a respiração após esforço","sensação de que a respiração não encaixa"];
const observations=["respiração nasal ou oral","ritmo respiratório","frequência","profundidade","presença de suspiros","necessidade frequente de respirar fundo","movimento do tórax","participação do abdômen","mobilidade das costelas","uso excessivo de pescoço e ombros","influência da postura","mudanças durante fala","mudanças durante concentração","resposta ao movimento e ao exercício","situações que aumentam o desconforto","percepção da própria respiração"];
const benefits=["compreender melhor sua própria respiração","identificar hábitos que antes passavam despercebidos","reconhecer situações que modificam seu padrão","melhorar sua consciência corporal","aprender práticas individualizadas","desenvolver maior conforto respiratório","perceber melhor a relação entre postura e respiração","aplicar estratégias no dia a dia","acompanhar sua evolução de forma mais consciente"];
const faqs=[
 ["Preciso ter algum problema respiratório?","Não. A avaliação também pode ser procurada por quem deseja compreender melhor o próprio padrão respiratório."],
 ["Vou aprender exercícios de respiração?","Dependendo do que for observado, podem ser indicadas práticas individualizadas de consciência e reeducação respiratória."],
 ["É um tratamento médico?","Não. O atendimento possui caráter complementar e não substitui diagnóstico ou acompanhamento médico."],
 ["Quanto tempo dura o processo?","A duração depende do que for identificado na avaliação inicial e dos objetivos individuais."],
 ["O atendimento serve para ansiedade?","A respiração pode se modificar durante estados de estresse ou ansiedade, mas o atendimento não substitui acompanhamento psicológico ou psiquiátrico quando indicado."],
 ["Tenho falta de ar. Posso fazer?","A falta de ar pode ter diferentes causas. Dependendo das características do sintoma e do histórico, poderá ser recomendada avaliação médica antes ou paralelamente ao trabalho respiratório."],
];
const processSteps=[
 ["01","Entendemos como você respira hoje","Conversamos sobre sua rotina, hábitos, percepções e situações em que sua respiração muda."],
 ["02","Observamos seu padrão respiratório","Analisamos ritmo, mecânica, postura, respiração nasal ou oral e resposta ao movimento."],
 ["03","Construímos seu mapa respiratório","Você entende de forma simples o que foi observado e quais pontos merecem atenção."],
 ["04","Definimos estratégias iniciais","Quando indicado, você aprende práticas individualizadas de consciência e reeducação respiratória."],
 ["05","Acompanhamos a evolução","Se houver necessidade, o processo continua com acompanhamento e reavaliação."],
];

function CTA({label="Quero entender minha respiração"}:{label?:string}){return <a className="button button-primary" href="#contato">{label}<span aria-hidden="true">→</span></a>}
function Eyebrow({children}:{children:React.ReactNode}){return <p className="eyebrow">{children}</p>}
function CheckList({items}:{items:string[]}){return <ul className="check-list">{items.map(item=><li key={item}><span aria-hidden="true">✓</span>{item}</li>)}</ul>}

export default function Home(){
 return <main>
  <header className="site-header">
   <a className="brand" href="#inicio" aria-label="Respirar, início"><span className="brand-mark" aria-hidden="true">R</span><span>Respirar<span>Avaliação individual</span></span></a>
   <nav aria-label="Navegação principal"><a href="#avaliacao">Avaliação</a><a href="#como-funciona">Como funciona</a><a href="#faq">Dúvidas</a></nav>
   <a className="button button-compact" href="#contato">Solicitar informações</a>
  </header>

  <section className="hero" id="inicio">
   <div className="hero-copy">
    <Eyebrow>Avaliação Respiratória Individual</Eyebrow>
    <h1>Sua respiração acontece automaticamente. <em>Mas você sabe como está respirando?</em></h1>
    <p className="lead">Conheça seu padrão respiratório, identifique hábitos que podem estar interferindo no seu conforto e descubra estratégias individualizadas para respirar de forma mais funcional.</p>
    <div className="hero-features"><span>Atendimento individualizado</span><span>Avaliação do padrão respiratório</span><span>Orientação prática</span><span>Abordagem responsável</span></div>
    <CTA/><p className="microcopy">Leva menos de 1 minuto para solicitar informações.</p>
   </div>
   <picture className="hero-media"><source media="(max-width: 700px)" srcSet={`${imageRoot}/hero-mobile.webp`}/><EditorialImage src={`${imageRoot}/hero.webp`} alt="Pessoa em ambiente iluminado observando naturalmente sua respiração." aspectRatio="16 / 10" priority sizes="(max-width: 900px) 100vw, 48vw"/></picture>
  </section>

  <section className="section identification" id="identificacao">
   <div className="section-grid">
    <div><Eyebrow>Reconhecimento</Eyebrow><h2>Talvez você já tenha percebido isso sem relacionar à sua respiração</h2><p className="section-intro">Alguns sinais podem passar despercebidos porque fazem parte da rotina. Você pode perceber, por exemplo:</p><CheckList items={symptoms}/><div className="callout"><p>Essas sensações podem ter diferentes causas.</p><p>Por isso, o primeiro passo não é tentar corrigir a respiração sozinho. É entender <strong>como você está respirando hoje</strong>.</p></div><CTA/></div>
    <EditorialImage src={`${imageRoot}/identification.webp`} alt="Pessoa trabalhando ao notebook com tensão discreta na região do tórax." aspectRatio="3 / 2" objectPosition="center"/>
   </div>
  </section>

  <section className="section observation-section">
   <div className="section-grid reverse">
    <EditorialImage src={`${imageRoot}/self-observation.webp`} alt="Mãos apoiadas suavemente nas costelas durante a observação da respiração." aspectRatio="4 / 3"/>
    <div><Eyebrow>Auto-observação</Eyebrow><h2>Você sabe como está respirando enquanto lê esta página?</h2><p>Sem tentar mudar nada, apenas observe por alguns segundos:</p><ul className="question-list"><li>O ar entra pelo nariz ou pela boca?</li><li>Seu tórax se movimenta muito?</li><li>Seu abdômen participa da respiração?</li><li>Seus ombros se elevam?</li><li>Sua respiração está silenciosa?</li><li>Você sente vontade de fazer uma inspiração profunda?</li></ul><p className="gentle-note">Não tente corrigir nada agora. Apenas perceba.</p><p>A maioria das pessoas presta atenção à alimentação, ao sono e aos exercícios, mas raramente observa um comportamento que acontece milhares de vezes por dia.</p><p className="single-word">Respirar.</p></div>
   </div>
  </section>

  <section className="section pillars" id="pilares">
   <div className="section-heading centered"><Eyebrow>Uma abordagem completa</Eyebrow><h2>Respirar bem não significa simplesmente respirar mais fundo</h2><p>Uma respiração funcional envolve diferentes aspectos do corpo e do comportamento. Por isso, o atendimento considera quatro pilares.</p></div>
   <div className="pillar-grid">
    <article><EditorialImage src={`${imageRoot}/pillars/biochemistry.webp`} alt="" aspectRatio="1 / 1"/><span>01</span><h3>Bioquímica</h3><p>Observamos ritmo, volume respiratório e a forma como o organismo responde às mudanças relacionadas à ventilação.</p></article>
    <article><EditorialImage src={`${imageRoot}/pillars/biomechanics.webp`} alt="" aspectRatio="1 / 1"/><span>02</span><h3>Biomecânica</h3><p>Analisamos como diafragma, tórax, costelas, postura e musculatura acessória participam da respiração.</p></article>
    <article><EditorialImage src={`${imageRoot}/pillars/psychophysiology.webp`} alt="" aspectRatio="1 / 1"/><span>03</span><h3>Psicofisiologia</h3><p>Avaliamos como tensão, alerta, estresse, concentração e relaxamento podem modificar o padrão respiratório.</p></article>
    <article><EditorialImage src={`${imageRoot}/pillars/behavior.webp`} alt="" aspectRatio="1 / 1"/><span>04</span><h3>Comportamento</h3><p>Investigamos hábitos e situações do cotidiano que podem fazer determinados padrões se repetirem automaticamente.</p></article>
   </div>
   <p className="pillar-summary">Por isso, o atendimento não começa ensinando uma técnica. <strong>Começa observando como você respira.</strong></p>
  </section>

  <section className="section assessment" id="avaliacao">
   <div className="section-grid">
    <div><Eyebrow>Avaliação individual</Eyebrow><h2>O que observamos na Avaliação Respiratória Individual</h2><p className="section-intro">Cada pessoa apresenta um padrão diferente. Durante a avaliação, podemos observar:</p><CheckList items={observations}/><p className="assessment-summary">O objetivo é transformar algo automático em algo que possa ser <strong>observado, compreendido e trabalhado de forma individualizada</strong>.</p></div>
    <EditorialImage src={`${imageRoot}/assessment.webp`} alt="Profissional conversa com cliente em ambiente claro e acolhedor." aspectRatio="16 / 9"/>
   </div>
  </section>

  <section className="section journey" id="como-funciona">
   <div className="section-heading centered"><Eyebrow>Como funciona</Eyebrow><h2>Uma jornada de compreensão da sua respiração</h2></div>
   <EditorialImage src={`${imageRoot}/journey.webp`} alt="" aspectRatio="16 / 9" className="journey-image"/>
   <ol className="steps">{processSteps.map(([number,title,text])=><li key={number}><span>{number}</span><div><h3>{title}</h3><p>{text}</p></div></li>)}</ol>
  </section>

  <section className="section contrast">
   <div className="section-heading centered"><Eyebrow>Do automático à consciência</Eyebrow><h2>Não é sobre respirar mais. É sobre compreender melhor como você respira.</h2></div>
   <div className="contrast-grid">
    <article className="before"><EditorialImage src={`${imageRoot}/contrast-before.webp`} alt="Pessoa no trabalho antes de compreender seu padrão respiratório." aspectRatio="4 / 5"/><div><span>Antes de compreender seu padrão</span><ul><li>Por que eu suspiro tanto?</li><li>Por que sinto que preciso respirar fundo?</li><li>Por que minha respiração muda sob pressão?</li><li>Por que meu pescoço fica tenso?</li><li>Qual técnica devo fazer?</li></ul></div></article>
    <article className="after"><EditorialImage src={`${imageRoot}/contrast-after.webp`} alt="Pessoa no mesmo ambiente com postura mais consciente e confortável." aspectRatio="4 / 5"/><div><span>O processo busca ajudar você a</span><CheckList items={["reconhecer quando seu padrão muda","identificar gatilhos","perceber tensões desnecessárias","compreender melhor seu corpo","saber quais práticas fazem sentido","reconhecer quando buscar outra avaliação"]}/></div></article>
   </div>
   <p className="contrast-summary">A proposta não é criar dependência de uma técnica. É desenvolver <strong>consciência, autonomia e compreensão</strong>.</p>
  </section>

  <section className="section benefits">
   <div className="section-grid reverse">
    <EditorialImage src={`${imageRoot}/benefits.webp`} alt="Pessoa caminha confortavelmente em ambiente urbano com natureza." aspectRatio="3 / 2"/>
    <div><Eyebrow>Mais autonomia no cotidiano</Eyebrow><h2>O que você pode desenvolver ao longo do processo</h2><p>A reeducação respiratória pode ajudar você a:</p><CheckList items={benefits}/><p className="disclaimer">Cada processo é individual e os resultados variam de pessoa para pessoa.</p></div>
   </div>
  </section>

  <section className="section safety">
   <div className="section-grid">
    <div><Eyebrow>Responsabilidade e limites</Eyebrow><h2>Nem todo desconforto respiratório é causado pela forma de respirar</h2><p>Falta de ar, cansaço e outros desconfortos podem ter diferentes causas. Por isso, um trabalho responsável precisa reconhecer seus limites.</p><div className="safety-steps"><article><span>01</span><h3>Avaliar</h3><p>Entender primeiro o padrão respiratório atual.</p></article><article><span>02</span><h3>Diferenciar</h3><p>Identificar quando determinada queixa pode precisar de investigação adicional.</p></article><article><span>03</span><h3>Encaminhar</h3><p>Orientar a procura de outro profissional de saúde sempre que necessário.</p></article></div><p><strong>O objetivo não é atribuir todos os sintomas à respiração.</strong></p><p className="disclaimer">A reeducação respiratória possui caráter complementar e não substitui diagnóstico ou tratamento médico.</p></div>
    <EditorialImage src={`${imageRoot}/safety.webp`} alt="Profissional escuta cliente em uma conversa clara e respeitosa." aspectRatio="3 / 2"/>
   </div>
  </section>

  <section className="section mini-exercise">
   <div className="exercise-card"><div><Eyebrow>Uma pausa de alguns segundos</Eyebrow><h2>Observe sua respiração agora</h2><p>Durante alguns segundos, sem tentar controlar:</p><CheckList items={["perceba se respira pelo nariz ou pela boca","observe o movimento do tórax","perceba se o abdômen participa","note se seus ombros se movimentam","observe se existe tensão","perceba se surge vontade de respirar profundamente"]}/><p className="gentle-note">Não tente melhorar. Não force uma respiração diferente. Apenas observe.</p><p>Se algumas dessas perguntas despertaram sua curiosidade, uma avaliação individual pode aprofundar essa percepção.</p><CTA/></div><EditorialImage src={`${imageRoot}/observation.webp`} alt="Pessoa de perfil observa sua respiração nasal de forma natural." aspectRatio="4 / 3"/></div>
  </section>

  <section className="section contact" id="contato">
   <EditorialImage src={`${imageRoot}/lead-form.webp`} alt="" aspectRatio="4 / 5" className="contact-image"/>
   <div className="contact-panel"><Eyebrow>Solicite informações</Eyebrow><h2>Quer entender melhor sua respiração?</h2><p>Preencha seus dados e receba informações sobre como funciona a Avaliação Respiratória Individual.</p><LeadForm/></div>
  </section>

  <section className="section faq" id="faq">
   <div className="faq-grid"><div><Eyebrow>Clareza para decidir</Eyebrow><h2>Dúvidas frequentes</h2><EditorialImage src={`${imageRoot}/faq.webp`} alt="" aspectRatio="16 / 9"/></div><div className="accordion">{faqs.map(([question,answer],index)=><details key={question} open={index===0}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</div></div>
  </section>

  <section className="final-cta">
   <EditorialImage src={`${imageRoot}/final-cta.webp`} alt="Pessoa próxima à luz natural em momento tranquilo de autoconsciência." aspectRatio="16 / 9" className="final-image"/>
   <div className="final-overlay"><Eyebrow>O primeiro passo é perceber</Eyebrow><h2>Sua respiração acontece milhares de vezes todos os dias</h2><p>Talvez seja hora de entender melhor como ela acontece.</p><p>Conheça seu padrão respiratório atual, identifique hábitos que podem estar interferindo no seu conforto e descubra quais estratégias podem fazer sentido para você.</p><CTA/><small>Solicite informações sobre a Avaliação Respiratória Individual.</small></div>
  </section>

  <footer><div><a className="brand footer-brand" href="#inicio"><span className="brand-mark">R</span><span>Respirar<span>Avaliação e Reeducação Respiratória</span></span></a><p>Abordagem individualizada, educativa e complementar.</p></div><div className="footer-links"><Link href="/politica-de-privacidade">Política de Privacidade</Link><Link href="/termos-de-uso">Termos de Uso</Link><a href="#contato">Contato</a></div><p className="footer-notice"><strong>Aviso:</strong> Este serviço não substitui avaliação, diagnóstico ou tratamento médico.</p><p className="copyright">© {new Date().getFullYear()} Avaliação e Reeducação Respiratória.</p></footer>
 </main>;
}