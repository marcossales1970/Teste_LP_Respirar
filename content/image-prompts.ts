export const visualStyle = `Editorial health and contemporary wellness photography: quiet luxury, humanized science, sophisticated, human, minimal, organic, premium. Natural light, clear contemporary interiors, organic texture, subtle movement, photographic depth, real people, realistic skin, asymmetrical composition, generous negative space. Off-white, sand, beige, soft gray, grayish blue, sage green and natural skin tones; restrained saturation. Keep lighting, color temperature, contrast, casting and photographic texture consistent across the campaign.`;

export const negativeBrief = `Avoid generic stock photography, spa advertising, clichÃƒÆ’Ã‚Â©d meditation poses, direct-to-camera model expressions, esoteric imagery, chakras, aura, mystical energy, glowing lungs, fantasy anatomy, supplement ads, hospital advertising, medical equipment, dramatic distress, plastic skin and overproduced scenes. Generate one standalone full-frame image only. Do not reproduce the reference collage layout. Do not add captions, labels, typography, grids, diagrams, transparent overlays or visualization effects. No text, logos or watermarks. Never imply cure or guaranteed clinical outcomes.`;

export interface ImagePrompt {
  id: string; outputName: string; aspectRatio: string; alt: string; prompt: string;
  kind?: "photo" | "abstract"; referenceGroup?: string;
}

const p = (image: ImagePrompt): ImagePrompt => ({ ...image, prompt: `${visualStyle}\n\nSCENE: ${image.prompt}\n\nNEGATIVE DIRECTION: ${negativeBrief}` });

export const imagePrompts: ImagePrompt[] = [
  p({ id:"hero-desktop", outputName:"hero", aspectRatio:"16:10", alt:"Pessoa em ambiente iluminado observando naturalmente sua respiraÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Â£o.", referenceGroup:"people",
    prompt:"Real adult near a softly lit window, profile or natural three-quarter view, subtle natural breathing, relaxed shoulders, calm and present but not meditating, modern minimal interior, warm daylight, soft depth of field, ample headline negative space." }),
  p({ id:"hero-mobile", outputName:"hero-mobile", aspectRatio:"4:5", alt:"Pessoa prÃƒÆ’Ã‚Â³xima a uma janela respirando de forma natural.", referenceGroup:"people",
    prompt:"Vertical mobile counterpart to the hero: real adult near a softly lit window, profile or three-quarter view, relaxed and naturally breathing, generous useful negative space." }),
  p({ id:"identification", outputName:"identification", aspectRatio:"3:2", alt:"Pessoa trabalhando ao notebook com tensÃƒÆ’Ã‚Â£o discreta na regiÃƒÆ’Ã‚Â£o do tÃƒÆ’Ã‚Â³rax.", referenceGroup:"people",
    prompt:"Adult working at a laptop, slightly leaning forward, subtle upper-chest tension, hand briefly touching upper chest or neck, candid everyday concentration, no dramatization." }),
  p({ id:"self-observation", outputName:"self-observation", aspectRatio:"4:3", alt:"MÃƒÆ’Ã‚Â£os apoiadas suavemente nas costelas durante a observaÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Â£o da respiraÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Â£o.", referenceGroup:"details",
    prompt:"Minimal close-up of a clothed adult torso with relaxed hands gently on lower ribs, observing natural breathing without forcing it, calm scientific curiosity." }),
  p({ id:"pillar-biochemistry", outputName:"pillars/biochemistry", aspectRatio:"1:1", alt:"", kind:"abstract", referenceGroup:"pillars",
    prompt:"Elegant abstract scientific visualization inspired by respiratory gas exchange and balance, subtle flowing particles and gradients, refined neutral blue-gray palette, no literal lungs or fake anatomy." }),
  p({ id:"pillar-biomechanics", outputName:"pillars/biomechanics", aspectRatio:"1:1", alt:"", kind:"abstract", referenceGroup:"pillars",
    prompt:"Four nested matte arcs expanding outward in a measured rhythm, expressed through spacing and curvature. Soft sand, sage and blue-gray surfaces on an off-white field. An elegant architectural paper sculpture filling the entire canvas." }),
  p({ id:"pillar-psychophysiology", outputName:"pillars/psychophysiology", aspectRatio:"1:1", alt:"", kind:"abstract", referenceGroup:"pillars",
    prompt:"Strictly nonfigurative interaction of two organic line fields moving from compressed irregular rhythm into open calm rhythm. The frame contains only subtle matte lines and neutral color fields; no person, body, nerves, light rays or glowing points." }),
  p({ id:"pillar-behavior", outputName:"pillars/behavior", aspectRatio:"1:1", alt:"", kind:"abstract", referenceGroup:"pillars",
    prompt:"Minimal conceptual image of repetition and habit formation through subtle looping motion patterns, human-centered behavioral science aesthetic." }),
  p({ id:"assessment", outputName:"assessment", aspectRatio:"16:9", alt:"Profissional conversa com cliente em ambiente claro e acolhedor.", referenceGroup:"care",
    prompt:"Professional having a calm one-on-one conversation with an adult client in a bright contemporary consultation space, attentively observing posture and breathing, human-centered care, no hospital or invasive equipment." }),
  p({ id:"journey", outputName:"journey", aspectRatio:"16:9", alt:"", kind:"abstract", referenceGroup:"abstract",
    prompt:"Minimal visual metaphor for a guided health journey: organic shapes progressing from observation to understanding to practice, understated scientific feel." }),
  p({ id:"contrast-before", outputName:"contrast-before", aspectRatio:"4:5", alt:"Pessoa concentrada no trabalho com tensÃƒÆ’Ã‚Â£o discreta nos ombros.", referenceGroup:"contrast",
    prompt:"Adult during a demanding work moment, subtle shoulder and upper-chest tension, focused expression, natural posture, understated discomfort. Represent confusion, never illness." }),
  p({ id:"contrast-after", outputName:"contrast-after", aspectRatio:"4:5", alt:"Pessoa no trabalho com postura confortÃƒÆ’Ã‚Â¡vel e ombros relaxados.", referenceGroup:"contrast",
    prompt:"Same adult man, same gray shirt, same desk and same camera angle as contrast-before. His shoulders rest lower, hands relaxed away from the shoulder, brow completely smooth, jaw soft, gentle neutral expression, comfortable upright posture and quiet self-awareness. A candid work pause with eyes open." }),
  p({ id:"benefits", outputName:"benefits", aspectRatio:"3:2", alt:"Pessoa caminha confortavelmente em ambiente urbano com natureza.", referenceGroup:"people",
    prompt:"Adult walking comfortably in a calm urban-natural setting, relaxed posture, autonomy and ease, soft morning daylight, no athletic-performance styling." }),
  p({ id:"safety", outputName:"safety", aspectRatio:"3:2", alt:"Profissional escuta cliente em uma conversa clara e respeitosa.", referenceGroup:"care",
    prompt:"Calm respectful conversation between practitioner and adult client, attentive listening, trust, clarity and professional boundaries in a neutral contemporary space." }),
  p({ id:"observation-exercise", outputName:"observation", aspectRatio:"4:3", alt:"Pessoa de perfil observa sua respiraÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Â£o nasal de forma natural.", referenceGroup:"details",
    prompt:"Quiet close-up of an adult in profile noticing natural nasal breathing, relaxed jaw and shoulders, clean neutral background, intimate but not clinical." }),
  p({ id:"lead-form", outputName:"lead-form", aspectRatio:"4:5", alt:"", referenceGroup:"details",
    prompt:"Minimal editorial still life only: one slender branch in a clear glass vessel, soft window shadow and very large clean negative space for a lead form. No person or human figure. Understated and noncompetitive." }),
  p({ id:"faq", outputName:"faq", aspectRatio:"16:9", alt:"", kind:"abstract", referenceGroup:"abstract",
    prompt:"Purely abstract architectural paper relief: three subtle matte layers resolving into one organized flowing pattern, off-white and sage-gray, lots of clean negative space. The frame contains shapes only; no people, text, letters, logos, diagrams, interface, anatomy or symbols." }),
  p({ id:"final-cta", outputName:"final-cta", aspectRatio:"16:9", alt:"Pessoa prÃƒÆ’Ã‚Â³xima ÃƒÆ’Ã‚Â  luz natural em momento tranquilo de autoconsciÃƒÆ’Ã‚Âªncia.", referenceGroup:"people",
    prompt:"Cinematic adult near open natural light, comfortable natural breathing, authentic candid expression, soft atmospheric depth, hopeful but understated." }),
];

export const imagePromptById = Object.fromEntries(imagePrompts.map((item) => [item.id, item])) as Record<string, ImagePrompt>;