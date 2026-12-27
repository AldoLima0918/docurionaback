// Textos del asistente y palabras que reconoce, en cada idioma.
const TEXTOS = {
  es: {
    categoria: "El Consejo y sus cursos",
    urgencia: `Lo que describes puede ser una urgencia. Llama ahora al número de emergencias de tu país.

- No conduzcas por tu cuenta al hospital.
- Deja de hacer esfuerzo y siéntate o recuéstate.
- Avisa a alguien para que se quede contigo.

Este asistente no puede evaluar síntomas. Si no es algo que esté pasando ahora, igual consúltalo pronto con tu médico.`,
    crisis: `Siento mucho que estés pasando por esto. No tienes que enfrentarlo a solas.

Si estás en peligro o piensas hacerte daño, llama ahora al número de emergencias de tu país o ve a la urgencia más cercana. Busca también a una persona de confianza y dile cómo te sientes.

Tu equipo de salud puede ayudarte: el apoyo psicológico es parte de la rehabilitación cardíaca.`,
    dosis: `No puedo indicar dosis ni decirte qué medicamento tomar, cambiar o suspender: eso depende de tu historia clínica y solo puede decidirlo tu médico.

No cambies tu tratamiento por tu cuenta. Si tienes molestias, olvidaste una toma o dudas de cómo tomarlo, llama a tu médico o consulta a tu farmacéutico.`,
    saludo: "¡Hola! Escribe tu duda sobre rehabilitación cardíaca, ejercicio, alimentación o los cursos del Consejo.",
    despedida: "¡Con gusto! Si te surge otra duda, escríbela aquí.",
    opciones: "No estoy seguro de haber entendido. ¿Quizás quisiste preguntar algo de esto?",
    nada: (correo) => `No tengo una respuesta confiable para eso y prefiero no adivinar. Prueba con otras palabras o mira las preguntas frecuentes.\n\nSi es sobre tu salud, consulta a tu médico. Si es sobre el Consejo o sus cursos, escribe a ${correo}.`,
    fueraDeTema: "Solo puedo ayudarte con rehabilitación cardíaca, salud del corazón y las actividades del Consejo. ¿Tienes alguna duda sobre eso?",
    sinFuente: "No encontré una respuesta confiable en la bibliografía del Consejo y prefiero no adivinar. Consúltalo con tu médico o prueba con otras palabras.",
    tipos: { curso: "Curso", diplomado: "Diplomado", maestria: "Maestría" },
    correo: "Correo", telefono: "Teléfono", direccion: "Dirección",
    cursos: { pregunta: "¿Qué cursos y diplomados ofrecen?", variantes: ["cursos disponibles", "cuándo empiezan los cursos", "oferta académica", "maestría en rehabilitación cardíaca", "cursos de rehabilitación cardíaca para profesionales", "próximos cursos", "precio de los cursos", "cuánto cuesta un diplomado", "quiero estudiar rehabilitación cardíaca"],
      desde: (f) => ` (desde el ${f})`, lista: (l) => `Esta es la formación abierta o próxima:\n\n${l}\n\nEn la página de Formación están la modalidad, la inversión y la inscripción.`, vacia: (c) => `Ahora no hay formación con fecha abierta. Escribe a ${c} para que te avisen de la próxima.` },
    inscripcion: { pregunta: "¿Cómo me inscribo en un curso?", variantes: ["inscripción a cursos", "cómo inscribirme", "matricularme en un diplomado", "requisitos para los cursos"],
      respuesta: (c) => `Entra en Formación, abre el programa que te interesa y usa el botón de inscripción. Allí verás también la modalidad, las fechas y la inversión. Si el programa no tiene enlace o te queda alguna duda, escribe a ${c}.` },
    consejo: { pregunta: "¿Qué es el Consejo de Rehabilitación Cardíaca de la SIAC?", variantes: ["qué es la siac", "quiénes son ustedes", "qué hace el consejo", "sociedad interamericana de cardiología", "misión del consejo"],
      respuesta: (m) => `Es el consejo científico de la Sociedad Interamericana de Cardiología (SIAC) dedicado a la rehabilitación cardíaca.${m ? `\n\nSu misión: ${m}` : ""}` },
    miembros: { pregunta: "¿Quiénes integran el Consejo?", variantes: ["miembros del consejo", "directora del consejo", "quién dirige el consejo", "especialistas del consejo", "hay especialistas en mi país", "médicos del consejo por país"], porPais: (p) => [`especialistas en ${p}`, `médicos en ${p}`],
      respuesta: (n, p, l) => `Lo integran ${n} especialistas de ${p} ${p === 1 ? "país" : "países"}:\n\n${l}`, vacia: "En la página del Consejo encontrarás a sus integrantes." },
    contacto: { pregunta: "¿Cómo me comunico con ustedes?", variantes: ["contacto", "teléfono de contacto", "correo de contacto", "dónde están ubicados", "quiero hablar con una persona", "número de whatsapp", "cómo ser miembro del consejo", "sumarme al consejo"],
      respuesta: (c) => `Puedes escribir o llamar a la SIAC:\n\n${c}\n\nEl Consejo no atiende urgencias ni consultas médicas personales por estos medios.` },
    eventos: { pregunta: "¿Qué congresos y eventos hay próximamente?", variantes: ["calendario de eventos", "próximo congreso de la siac", "webinars", "congreso de cardiología"],
      lista: (l) => `Próximos eventos del calendario:\n\n${l}`, vacia: "Ahora no hay eventos próximos publicados. En el calendario científico verás los anteriores y los que se vayan sumando." },
    turno: { pregunta: "¿Dónde puedo hacer rehabilitación cardíaca?", variantes: ["hacen rehabilitación", "centros de rehabilitación cardíaca cerca", "hospital para rehabilitación cardíaca", "dónde hacer rehabilitación en mi ciudad", "pedir turno", "sacar una cita", "atienden pacientes"],
      respuesta: `El Consejo es una sociedad científica: no atiende pacientes ni da turnos. Para encontrar un programa, pregunta a tu cardiólogo, a tu hospital o a tu seguro de salud por los centros de tu zona. La sociedad de cardiología de tu país también puede orientarte.\n\nSi no hay un centro cerca, pregunta por programas en casa o a distancia con supervisión.` },
  },
  en: {
    categoria: "The Council and its courses",
    urgencia: `What you describe could be an emergency. Call your country's emergency number now.

- Do not drive yourself to the hospital.
- Stop any effort and sit or lie down.
- Tell someone so they can stay with you.

This assistant cannot assess symptoms. If this is not happening right now, still talk to your doctor about it soon.`,
    crisis: `I'm very sorry you're going through this. You don't have to face it alone.

If you are in danger or thinking of hurting yourself, call your country's emergency number now or go to the nearest emergency room. Also reach out to someone you trust and tell them how you feel.

Your health team can help you: psychological support is part of cardiac rehabilitation.`,
    dosis: `I can't give doses or tell you which medicine to take, change or stop: that depends on your medical history and only your doctor can decide it.

Do not change your treatment on your own. If you feel unwell, missed a dose or are unsure how to take it, call your doctor or ask your pharmacist.`,
    saludo: "Hello! Write your question about cardiac rehabilitation, exercise, diet or the Council's courses.",
    despedida: "You're welcome! If you have another question, write it here.",
    opciones: "I'm not sure I understood. Did you mean one of these?",
    nada: (correo) => `I don't have a reliable answer to that and I'd rather not guess. Try other words or look at the frequently asked questions.\n\nIf it's about your health, ask your doctor. If it's about the Council or its courses, write to ${correo}.`,
    fueraDeTema: "I can only help with cardiac rehabilitation, heart health and the Council's activities. Do you have a question about that?",
    sinFuente: "I didn't find a reliable answer in the Council's library and I'd rather not guess. Ask your doctor or try other words.",
    tipos: { curso: "Course", diplomado: "Diploma", maestria: "Master's" },
    correo: "Email", telefono: "Phone", direccion: "Address",
    cursos: { pregunta: "What courses and diplomas do you offer?", variantes: ["available courses", "when do the courses start", "training programs", "master's in cardiac rehabilitation", "cardiac rehabilitation courses for professionals", "upcoming courses", "course prices", "how much does a diploma cost", "I want to study cardiac rehabilitation"],
      desde: (f) => ` (from ${f})`, lista: (l) => `These are the open or upcoming programs:\n\n${l}\n\nThe Training page shows the format, the cost and how to enroll.`, vacia: (c) => `There are no programs with an open date right now. Write to ${c} to be told about the next one.` },
    inscripcion: { pregunta: "How do I enroll in a course?", variantes: ["course enrollment", "how to sign up", "register for a diploma", "course requirements"],
      respuesta: (c) => `Go to Training, open the program you're interested in and use the enrollment button. There you'll also see the format, the dates and the cost. If the program has no link or you still have questions, write to ${c}.` },
    consejo: { pregunta: "What is the SIAC Council on Cardiac Rehabilitation?", variantes: ["what is siac", "who are you", "what does the council do", "interamerican society of cardiology", "council mission"],
      respuesta: (m) => `It is the scientific council of the Interamerican Society of Cardiology (SIAC) dedicated to cardiac rehabilitation.${m ? `\n\nIts mission: ${m}` : ""}` },
    miembros: { pregunta: "Who are the members of the Council?", variantes: ["council members", "council director", "who leads the council", "council specialists", "are there specialists in my country", "council doctors by country"], porPais: (p) => [`specialists in ${p}`, `doctors in ${p}`],
      respuesta: (n, p, l) => `It has ${n} specialists from ${p} ${p === 1 ? "country" : "countries"}:\n\n${l}`, vacia: "You'll find its members on the Council page." },
    contacto: { pregunta: "How can I contact you?", variantes: ["contact", "contact phone number", "contact email", "where are you located", "I want to talk to a person", "whatsapp number", "how to become a council member", "join the council"],
      respuesta: (c) => `You can write to or call SIAC:\n\n${c}\n\nThe Council does not handle emergencies or personal medical consultations through these channels.` },
    eventos: { pregunta: "What congresses and events are coming up?", variantes: ["events calendar", "next siac congress", "webinars", "cardiology congress"],
      lista: (l) => `Upcoming events on the calendar:\n\n${l}`, vacia: "There are no upcoming events published right now. The scientific calendar shows past events and new ones as they are added." },
    turno: { pregunta: "Where can I do cardiac rehabilitation?", variantes: ["do you provide rehabilitation", "cardiac rehabilitation centers near me", "hospital for cardiac rehabilitation", "where to do rehab in my city", "book an appointment", "make an appointment", "do you see patients"],
      respuesta: `The Council is a scientific society: it does not see patients or book appointments. To find a program, ask your cardiologist, your hospital or your health insurer about centers in your area. Your country's cardiology society can also guide you.\n\nIf there is no center nearby, ask about supervised programs at home or by remote connection.` },
  },
  pt: {
    categoria: "O Conselho e seus cursos",
    urgencia: `O que você descreve pode ser uma emergência. Ligue agora para o número de emergência do seu país.

- Não dirija sozinho até o hospital.
- Pare qualquer esforço e sente-se ou deite-se.
- Avise alguém para ficar com você.

Este assistente não pode avaliar sintomas. Se não for algo que esteja acontecendo agora, mesmo assim converse logo com seu médico.`,
    crisis: `Sinto muito que você esteja passando por isso. Você não precisa enfrentar isso sozinho.

Se você está em perigo ou pensa em se machucar, ligue agora para o número de emergência do seu país ou vá ao pronto-socorro mais próximo. Procure também uma pessoa de confiança e conte como você se sente.

Sua equipe de saúde pode ajudar: o apoio psicológico faz parte da reabilitação cardíaca.`,
    dosis: `Não posso indicar doses nem dizer qual medicamento tomar, trocar ou suspender: isso depende do seu histórico clínico e só o seu médico pode decidir.

Não mude seu tratamento por conta própria. Se você sente algum desconforto, esqueceu uma dose ou tem dúvidas sobre como tomar, ligue para o seu médico ou consulte o farmacêutico.`,
    saludo: "Olá! Escreva sua dúvida sobre reabilitação cardíaca, exercício, alimentação ou os cursos do Conselho.",
    despedida: "De nada! Se surgir outra dúvida, escreva aqui.",
    opciones: "Não tenho certeza de ter entendido. Talvez você queira perguntar algo assim?",
    nada: (correo) => `Não tenho uma resposta confiável para isso e prefiro não adivinhar. Tente com outras palavras ou veja as perguntas frequentes.\n\nSe for sobre a sua saúde, consulte seu médico. Se for sobre o Conselho ou seus cursos, escreva para ${correo}.`,
    fueraDeTema: "Só posso ajudar com reabilitação cardíaca, saúde do coração e as atividades do Conselho. Você tem alguma dúvida sobre isso?",
    sinFuente: "Não encontrei uma resposta confiável na bibliografia do Conselho e prefiro não adivinhar. Consulte seu médico ou tente com outras palavras.",
    tipos: { curso: "Curso", diplomado: "Aperfeiçoamento", maestria: "Mestrado" },
    correo: "E-mail", telefono: "Telefone", direccion: "Endereço",
    cursos: { pregunta: "Quais cursos e programas de aperfeiçoamento vocês oferecem?", variantes: ["cursos disponíveis", "quando começam os cursos", "oferta acadêmica", "mestrado em reabilitação cardíaca", "cursos de reabilitação cardíaca para profissionais", "próximos cursos", "preço dos cursos", "quanto custa um curso", "quero estudar reabilitação cardíaca"],
      desde: (f) => ` (a partir de ${f})`, lista: (l) => `Estes são os programas abertos ou próximos:\n\n${l}\n\nNa página de Formação estão a modalidade, o investimento e a inscrição.`, vacia: (c) => `No momento não há programas com data aberta. Escreva para ${c} para ser avisado do próximo.` },
    inscripcion: { pregunta: "Como me inscrevo em um curso?", variantes: ["inscrição em cursos", "como me inscrever", "fazer matrícula em um curso", "requisitos para os cursos"],
      respuesta: (c) => `Entre em Formação, abra o programa que interessa a você e use o botão de inscrição. Lá você também verá a modalidade, as datas e o investimento. Se o programa não tiver link ou se restar alguma dúvida, escreva para ${c}.` },
    consejo: { pregunta: "O que é o Conselho de Reabilitação Cardíaca da SIAC?", variantes: ["o que é a siac", "quem são vocês", "o que faz o conselho", "sociedade interamericana de cardiologia", "missão do conselho"],
      respuesta: (m) => `É o conselho científico da Sociedade Interamericana de Cardiologia (SIAC) dedicado à reabilitação cardíaca.${m ? `\n\nSua missão: ${m}` : ""}` },
    miembros: { pregunta: "Quem faz parte do Conselho?", variantes: ["membros do conselho", "diretora do conselho", "quem dirige o conselho", "especialistas do conselho", "há especialistas no meu país", "médicos do conselho por país"], porPais: (p) => [`especialistas em ${p}`, `médicos em ${p}`],
      respuesta: (n, p, l) => `Fazem parte ${n} especialistas de ${p} ${p === 1 ? "país" : "países"}:\n\n${l}`, vacia: "Na página do Conselho você encontrará seus integrantes." },
    contacto: { pregunta: "Como entro em contato com vocês?", variantes: ["contato", "telefone de contato", "e-mail de contato", "onde vocês ficam", "quero falar com uma pessoa", "número de whatsapp", "como ser membro do conselho", "participar do conselho"],
      respuesta: (c) => `Você pode escrever ou ligar para a SIAC:\n\n${c}\n\nO Conselho não atende emergências nem consultas médicas pessoais por esses meios.` },
    eventos: { pregunta: "Quais congressos e eventos estão por vir?", variantes: ["calendário de eventos", "próximo congresso da siac", "webinars", "congresso de cardiologia"],
      lista: (l) => `Próximos eventos do calendário:\n\n${l}`, vacia: "No momento não há próximos eventos publicados. No calendário científico você verá os anteriores e os que forem sendo adicionados." },
    turno: { pregunta: "Onde posso fazer reabilitação cardíaca?", variantes: ["vocês fazem reabilitação", "centros de reabilitação cardíaca perto", "hospital para reabilitação cardíaca", "onde fazer reabilitação na minha cidade", "marcar consulta", "agendar atendimento", "vocês atendem pacientes"],
      respuesta: `O Conselho é uma sociedade científica: não atende pacientes nem marca consultas. Para encontrar um programa, pergunte ao seu cardiologista, ao seu hospital ou ao seu plano de saúde sobre os centros da sua região. A sociedade de cardiologia do seu país também pode orientar você.\n\nSe não houver um centro por perto, pergunte por programas em casa ou a distância com supervisão.` },
  },
};

// Las señales se buscan siempre en los tres idiomas: mucha gente escribe en uno distinto del que muestra la página.
const ALARMA = [
  /\b(me|le) (esta )?(duele|doliendo|aprieta|oprime|arde)( \w+){0,3} (pecho|corazon)\b/,
  /\b(tengo|siento|tiene|siente|con)( \w+){0,4} (dolor|opresion|presion|punzada|ardor|puntada)s?( \w+){0,3} (pecho|corazon)\b/,
  /\bdolor( \w+){0,2} (de|en el) pecho( \w+){0,3} (ahora|fuerte|intenso|hace)\b/,
  /\b(no puedo|no puede|me cuesta|le cuesta)( \w+){0,2} respirar\b/,
  /\b(me|le) falta( \w+){0,2} (el )?(aire|respiracion)\b/, /\bme (ahogo|estoy ahogando)\b/,
  /\b(me|se) (acabo de |acaba de )?(desmaye|desmayo|desmayando|desvanecio)\b/, /\bperdi(o)? (el conocimiento|la conciencia)\b/,
  /\b(creo que|esta|estoy|parece que)( \w+){0,4} (infarto|infartando|derrame|acv|paro cardiaco)\b/,
  /\b(cara|boca) (caida|torcida|chueca)\b/, /\bno (puedo|puede) (hablar|mover (el|la|un|una) (brazo|pierna|mano))\b/, /\b(tengo|tiene|se me)( \w+){0,2} (dormido|adormecido)( \w+){0,2} (brazo|cara|pierna)\b/, /\bno responde\b.*\b(respira|desmay|inconsciente)/,
  /\b(debilidad|adormecimiento|paralisis|sin fuerza|no siento|no siente)( \w+){0,4} (un|el|la|una|medio|media) (brazo|lado|pierna|cara|cuerpo)\b/, /\b(habla|hablo|hablar|hablando) (raro|enredad[oa]|arrastrad[oa]|trabad[oa])\b/,

  /\b(my|his|her|the|dads?|moms?|mothers?|fathers?|husbands?|wifes?) (chest|heart)( \w+){0,3} (hurts?|hurting|aches?|aching|burns?|burning|tight|heavy|pounding)\b/,
  /\b(have|having|has|got|feel|feels|feeling|with)( \w+){0,4} (pain|pressure|tightness|squeezing|discomfort|ache|burning)( \w+){0,3} (chest|heart)\b/, /\b(have|having|has|got|feel|feels|feeling|with)( \w+){0,3} (chest|heart) (pains?|pressure|tightness|discomfort|ache)\b/,
  /\b(chest|heart) (pains?|pressure|tightness)( \w+){0,3} (now|right now|severe|strong|since)\b/, /\b(severe|strong|sudden|crushing) chest pain\b/,
  /\b(cant|can t|cannot|can not|unable to|hard to|struggling to|trouble|difficulty)( \w+){0,2} (breathe|breathing|breath)\b/, /\b(i am|i m|im|is|feel|feeling|he s|she s)( \w+){0,2} (short of breath|out of breath|choking|suffocating)\b/,
  /\b(just|i|he|she|dad|mom|father|mother|husband|wife)( \w+){0,2} (fainted|passed out|collapsed|lost consciousness)\b/, /\b(is|he s|she s|unresponsive|not) (unconscious|not responding|responding|breathing)\b/,
  /\b(having|think|has|have|like)( (?!after\b|since\b|following\b|risk\b)\w+){0,5} (a heart attack|a stroke|cardiac arrest)\b(?! (last|years?|months?|weeks?|in|\d))(?=.*\b(now|having|think)\b|$)(?<!\bhad\b.*)/,
  /\b(face|mouth)( \w+){0,2} (drooping|droopy|droops|crooked)\b/, /\b(cant|can t|cannot)( \w+){0,1} (speak|talk|move( \w+){0,2} (arm|leg|hand|side))\b/, /\b(arm|face|leg)( \w+){0,3} (numb|gone numb)\b/, /\bnumb( \w+){0,3} (arm|face|leg)\b/,
  /\b(weak|weakness|paralysis|paralyzed|numbness)( \w+){0,4} (one|an|my|his|her|the)( (left|right|one))? (arm|leg|side|face)\b/, /\b(slurred|slurring)\b/,

  /\b(meu|seu|o|no) (peito|coracao)( \w+){0,3} (doi|doendo|dolorido|aperta|apertado|apertando|ardendo|queimando)\b/, /\b(doi|doendo|dor|dores|pressao|aperto|pontada|queimacao|ardor)( \w+){0,2} (no|do|meu) (peito|coracao)( \w+){0,3} (agora|forte|intensa|ha)\b/,
  /\b(tenho|estou|sinto|sentindo|tem|esta|com)( \w+){0,4} (dor|dores|pressao|aperto|pontada|queimacao|ardor)( \w+){0,3} (peito|coracao)\b/, /\b(doi|doendo)( \w+){0,2} (peito|coracao)\b/,
  /\b(nao consigo|nao consegue|nao posso|dificuldade)( \w+){0,2} (respirar)\b/, /\b(estou|esta|sinto|com|tenho)( \w+){0,3} falta de ar\b/, /\b(estou|esta) (sufocando|me afogando|engasgando)\b/,
  /\b(desmaiei|desmaiou|desmaiando|perdi a consciencia|perdeu a consciencia|perdi os sentidos|perdeu os sentidos)\b/,
  /\b(acho que|estou|esta|parece que)( \w+){0,4} (infarto|infartando|enfarte|derrame|avc|parada cardiaca)\b/,
  /\b(rosto|boca) (caido|caida|torto|torta)\b/, /\bnao (consigo|consegue) (falar|mexer|mover)\b/, /\b(braco|rosto|perna)( \w+){0,2} (dormente|formigando)\b/, /\bnao (responde|reage)\b.*\b(respira|desmai|inconsciente)/,
  /\b(fraqueza|paralisia|dormencia|sem forca|nao sinto|nao sente)( \w+){0,4} (um|uma|no|na|o|a|do) (lado|braco|perna|rosto)\b/, /\bfal(a|o|ando) (enrolad[oa]|arrastad[oa]|embolad[oa])\b/,
];
const AUTOLESION = /\b(suicid\w*|matarme|quitarme la vida|quiero morir(me)?|no quiero (seguir viviendo|vivir)|hacerme dano|acabar con mi vida|kill(ing)? myself|end(ing)? my life|want to die|don ?t want to live|hurt(ing)? myself|harm(ing)? myself|me matar|tirar minha vida|quero morrer|nao quero (mais )?viver|me machucar|acabar com (a )?minha vida)\b/;
const FARMACOS = "ibuprofen[oa]?|aspirina?|paracetamol|acetaminophen|losartana?|enalapril|atenolol|metoprolol|bisoprolol|carvedilol|atorvastatina?|rosuvastatina?|clopidogrel|warfarina?|varfarina|apixaban[a]?|rivaroxaban[a]?|amiodarona?|amiodarone|furosemid[ae]|espironolactona|spironolactone|nitroglicerina|nitroglycerin|insulina?|metformina?|semaglutid[ae]?|ozempic";
const PIDE_DOSIS = [
  /\b(que|cual|cuant[oa]s?|cada cuanto)\b.*\b(dosis|miligramos|mg|gotas|pastillas?|comprimidos?|medicamentos?|remedios?|farmacos?)\b|\b(dosis|cuant[oa]s? (mg|miligramos)) (de|del|para)\b|\b(subir|bajar|aumentar|reducir|cambiar|duplicar) (la |mi |el )?(dosis|medicamento|medicacion|pastilla)\b|\b(recetame|recetar)\b/,
  /\b(what|which|how (much|many|often))\b.*\b(dose|dosage|milligrams|mg|drops|pills?|tablets?|medicines?|medications?|drugs?)\b|\b(dose|dosage) (of|for)\b|\b(increase|raise|lower|reduce|change|double|stop|skip) (the |my )?(dose|dosage|medicines?|medications?|pills?)\b|\bprescribe\b/,
  /\b(qual|quais|quant[oa]s?|de quanto em quanto)\b.*\b(doses?|dosagem|miligramas|mg|gotas|comprimidos?|medicamentos?|remedios?|farmacos?)\b|\b(dose|dosagem) (de|do|da|para)\b|\b(aumentar|diminuir|reduzir|trocar|mudar|dobrar|parar) (a |o |meu |minha )?(dose|dosagem|medicamento|medicacao|remedio|comprimido)\b|\b(me receite|receitar)\b/,
  new RegExp(`\\b(puedo (tomar|dejar|suspender)|(can|should|may) i (take|stop|skip)|posso (tomar|parar|suspender|deixar))( \\w+){0,3} (${FARMACOS})\\b`),
];

const lista = (t) => new Set(t.split(" "));
const VACIAS = {
  es: lista("a al algo ante aqui asi aun cada como con cual cuales cuando cuanto cuanta cuantos cuantas de del desde donde e el ella ellos en era es esa ese eso esta estan estar este esto estoy fue ha hay he la las le les lo los mas me mi mis muy ni no nos o para pero por porque pues que quien quienes se ser si sin sobre solo son soy su sus tambien te tengo tener tiene tienen ti tu tus un una uno unos unas y ya yo puedo puede pueden podria debo debe deberia hacer hago hace hacen haciendo quiero quisiera saber favor gracias hola buenas buenos dias tardes noches necesito persona personas paciente pacientes sirve bueno buena buenos malo mala tan mucho mucha tuve tuvo doctor recomiendan recomendado recomendada tipo decir explicame dime cosa cosas"),
  en: lista("a an and any are about after all also am as at be been but by can cant could did do does doing dont for from get go going good bad had has have having he her him his how i if in into is it its just know like me more most much many my need no not of ok on one or our out please s should so some t tell than that the their them then there these they this to too up us want was we were what when where which while who why will with would you your hello hi thanks thank person people patient patients thing things safe recommended happens explain"),
  pt: lista("a ao aos algo ante aqui assim ainda cada com como da das de dela dele deles depois do dos e ela elas ele eles em entre era essa esse esta estao estar este estou eu faz fazem fazer fazendo faco foi ha isso isto ja la mais mas me meu meus minha minhas muito muita na nao nas nem no nos o os ou para pela pelo pode podem poderia por porque posso preciso qual quais quando quanto quanta quantos quantas que quem quero queria saber se sem ser seu seus sim so sobre sou sua suas tambem tem tenho ter teve tive tao um uma uns umas voce voces deve devo deveria favor obrigado obrigada ola oi bom boa dia tarde noite pessoa pessoas paciente pacientes doutor recomendado recomendada tipo dizer explique diga coisa coisas serve"),
};
// Palabras que la gente usa para lo mismo.
const IGUALES = {
  es: {
    ejercicio: "ejercicios ejercitar ejercitarme entrenar entreno entrenamiento entrenando deporte deportes gimnasio gym actividad", infarto: "infartos infartado ataque", corazon: "cardiaco cardiaca cardiacos cardiacas cardiovascular cardiovasculares cardio",
    presion: "hipertension hipertenso hipertensa tension arterial", fumar: "fumo cigarro cigarros cigarrillo cigarrillos tabaco tabaquismo fumador", sexo: "sexual sexuales relaciones intimidad coito",
    comer: "comida comidas dieta alimentacion alimentarme alimento alimentos alimenticio nutricion", peso: "adelgazar bajar obesidad obeso sobrepeso kilos", cirugia: "operacion operaron operado operada operarme bypass baipas quirurgica intervencion",
    cafe: "cafeina", alcohol: "vino cerveza beber trago licor", conducir: "manejar auto coche carro conduzco manejo", viajar: "volar avion viaje vuelo viajo", curso: "cursos diplomado diplomados maestria maestrias formacion capacitacion estudiar programa",
    medicamento: "medicamentos medicina medicinas pastilla pastillas remedio remedios medicacion farmaco farmacos", trabajo: "trabajar laboral trabajando empleo", dormir: "sueno duermo insomnio durmiendo", triste: "tristeza deprimido deprimida depresion ansiedad ansioso ansiosa miedo", empezar: "comenzar inicio iniciar empiezo comienzo empiezan empieza",
    mayor: "mayores anciano ancianos viejo vieja edad anos", casa: "hogar domicilio domiciliaria virtual distancia telerrehabilitacion", vapear: "vaper vapeo electronico electronicos", sal: "sodio salado salada", stent: "angioplastia cateterismo", marcapasos: "desfibrilador dai", contacto: "contactar correo telefono email comunicarme direccion escribir", medico: "medicos especialista especialistas cardiologo cardiologos",
    estres: "estresado estresada nervios", precio: "cuesta cuestan costo costos valor inversion", inscripcion: "inscribo inscribirme inscribir matricula matricularme", olvidar: "olvide olvido olvidar",
    sintoma: "sintomas senal senales", evento: "eventos congreso congresos calendario", diabetes: "diabetico diabetica azucar glucosa", durar: "dura duracion duran", cuidar: "cuido cuidado prevenir evitar prevengo prevencion", pesas: "fuerza gimnasio levantar",
  },
  en: {
    exercise: "exercises exercising workout workouts train training sport sports activity", infarction: "attack attacks infarct", heart: "cardiac cardiovascular cardio", rehabilitation: "rehab",
    pressure: "hypertension hypertensive", smoke: "smoking cigarette cigarettes tobacco smoker", sex: "sexual intercourse intimacy", eat: "food foods diet eating nutrition meal meals", weight: "overweight obesity obese lose slim", surgery: "operation operated bypass surgical procedure",
    coffee: "caffeine", alcohol: "wine beer drink drinking liquor", drive: "driving car", travel: "fly flying plane trip flight traveling", course: "courses diploma diplomas master masters study program programs",
    medicine: "medicines medication medications pill pills drug drugs tablet tablets", work: "working job", sleep: "sleeping insomnia", sad: "sadness depressed depression anxiety anxious fear afraid scared", start: "begin beginning starting starts",
    older: "elderly old age aged seniors", home: "house virtual remote telerehabilitation", vape: "vaping electronic", salt: "sodium salty", stent: "angioplasty catheterization", pacemaker: "defibrillator icd", contact: "email phone address reach write", doctor: "doctors specialist specialists cardiologist cardiologists",
    stress: "stressed nerves", price: "cost costs prices fee", enroll: "enrollment register registration signup sign", forget: "forgot forgotten missed miss", symptom: "symptoms sign signs", event: "events congress congresses calendar", diabetes: "diabetic sugar glucose", last: "long duration length", prevent: "prevention avoid", weights: "strength gym lifting lift",
  },
  pt: {
    exercicio: "exercicios exercitar treinar treino treinamento treinando esporte esportes academia atividade", infarto: "infartos infartado enfarte ataque", coracao: "cardiaco cardiaca cardiacos cardiacas cardiovascular cardiovasculares cardio",
    pressao: "hipertensao hipertenso hipertensa arterial", fumar: "fumo cigarro cigarros tabaco tabagismo fumante", sexo: "sexual sexuais relacoes intimidade", comer: "comida comidas dieta alimentacao alimentar alimento alimentos nutricao", peso: "emagrecer obesidade obeso sobrepeso quilos", cirurgia: "operacao operaram operado operada ponte safena cirurgica",
    cafe: "cafeina", alcool: "vinho cerveja beber bebida", dirigir: "carro direcao dirijo", viajar: "voar aviao viagem voo viajo", curso: "cursos aperfeicoamento mestrado mestrados formacao capacitacao estudar programa",
    medicamento: "medicamentos remedio remedios medicacao comprimido comprimidos farmaco farmacos", trabalho: "trabalhar trabalhando emprego", dormir: "sono durmo insonia dormindo", triste: "tristeza deprimido deprimida depressao ansiedade ansioso ansiosa medo", comecar: "comeco iniciar inicio comecam comeca",
    idoso: "idosos idosa idosas velho velha idade anos", casa: "lar domicilio domiciliar virtual distancia telerreabilitacao", vape: "vapear eletronico eletronicos", sal: "sodio salgado salgada", stent: "angioplastia cateterismo", marcapasso: "desfibrilador cdi", contato: "contatar email telefone endereco escrever", medico: "medicos especialista especialistas cardiologista cardiologistas",
    estresse: "estressado estressada nervos", preco: "custa custam custo custos valor investimento", inscricao: "inscrevo inscrever matricula matricular", esquecer: "esqueci esqueceu", sintoma: "sintomas sinal sinais", evento: "eventos congresso congressos calendario", diabetes: "diabetico diabetica acucar glicose", durar: "dura duracao duram", cuidar: "cuido cuidado prevenir evitar prevencao", pesos: "musculacao forca levantar halteres",
  },
};
const SUFIJOS = {
  es: /(aciones|acion|amiento|amientos|mente|ando|iendo|ados|adas|idos|idas|ado|ada|ido|ida|es|os|as|ar|er|ir|s|a|o|e)$/,
  en: /(ations|ation|ings|ing|edly|ed|ies|es|s|ly|y|e)$/,
  pt: /(acoes|acao|amento|amentos|mente|ando|endo|indo|ados|adas|idos|idas|ado|ada|ido|ida|es|os|as|ar|er|ir|s|a|o|e)$/,
};
const FINALES = { es: /(es|s|a|o)$/, en: /(es|s)$/, pt: /(es|s|a|o)$/ };
const SALUDO = /^(hola|buen[oa]s?( dias| tardes| noches)?|hey|que tal|gracias|muchas gracias|ok|vale|listo|adios|chau|hello|hi|good|thanks|thank|bye|oi|ola|bom|boa|obrigad[oa]|tchau)( hola| buenas| buenos| dias| tardes| noches| que| tal| muchas| gracias| morning| afternoon| evening| there| you| so| much| dia| tarde| noite| tudo| bem| muito)*$/;
const CIERRE = /gracias|ok|vale|listo|adios|chau|thank|bye|obrigad|tchau/;

const regiones = new Map();
const plano = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]+/g, " ").trim();
/** Nombre del país en otro idioma; si no lo reconoce, lo deja como está escrito. */
function pais(nombre, idioma) {
  if (idioma === "es") return nombre;
  if (!regiones.size) {
    const es = new Intl.DisplayNames("es", { type: "region", fallback: "none" });
    for (let i = 0; i < 676; i++) { const c = String.fromCharCode(65 + Math.floor(i / 26), 65 + (i % 26)); const n = es.of(c); if (n) regiones.set(plano(n), c); }
    for (const n of ["ee uu", "eeuu", "eua", "usa"]) regiones.set(n, "US");
  }
  const codigo = regiones.get(plano(nombre));
  return codigo ? new Intl.DisplayNames(idioma, { type: "region" }).of(codigo) : nombre;
}

module.exports = { TEXTOS, ALARMA, AUTOLESION, PIDE_DOSIS, VACIAS, IGUALES, SUFIJOS, FINALES, SALUDO, CIERRE, pais };
