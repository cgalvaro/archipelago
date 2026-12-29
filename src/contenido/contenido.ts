// Contenido de la página: todo el texto visible sale de aquí, en inglés y en español.
import type { IslaId } from '../mundo/mapa';
/** Hito: [texto, fecha, n.º de trofeo o 0, enlace]. Foto: [fichero, pie, estilo de recorte]. */
export type Hito=[string,string,number,string?];
export interface Isla{id:IslaId;n:string;nombre:string;fase:string;sub:string;a:string;h:Hito[];fotos?:[string,string,string?][];año?:string;futuro?:number}
export interface Guion{hola:string[][];temas:{q:string[];h:number;r:string[][]}[]}
export const TROFEOS: [string,string][]=[
 ['Full-time offer from BCG after the 2026 internship','trabajo'],
 ['baby vc: from fellow to Community Lead in six months; a 100+ person event','babyvc'],
 ['First marathon, Madrid 2026','libre'],
 ['A year at Boston University','estudios'],
 ['Excellence Scholarship from the Madrid region, three times','estudios'],
];
// La página va en inglés. Las cuatro primeras islas van en orden cronológico, de oeste a este, y las une la ruta;
// la última es lo que viene. Las otras dos no tienen fecha y quedan al sur. Cada isla lleva dos o tres fotos; Projects, una por proyecto.
export const ISLAS: Isla[]=[
 {id:'estudios',n:'Studies',nombre:'Studies',fase:'2021 — 2027',año:'2021',sub:'ICAI in Madrid and a year in Boston.',a:'#c8553d',
  fotos:[['fotos/recurso/boston_university.jpg','Boston University'],
         ['fotos/tfg/02_microscopio_poros.jpeg','Scaffold pores under the microscope, thesis, 2025','width:249%;height:auto;max-width:none;margin:-20% 0 0 -7.6%'],   // recorte: el original es una captura con la interfaz del microscopio
         ['fotos/mias/icai.webp','ICAI, Madrid']],
  h:[['ICAI, Madrid: Industrial Engineering and Business Administration at the same time, then the MSc in Industrial Engineering.','2021 — 2027',0],['A full year at Boston University, with three consulting and finance clubs.','2024 — 2025',4],['Excellence Scholarship from the Madrid regional government, three years running.','2024, 2025 and 2026',5],['Research: 3D-printed porous scaffolds for bone regeneration, tested up to one million cycles.','Thesis, Jun 2025',0]]},
 {id:'trabajo',n:'Work',nombre:'Work',fase:'2025 — TODAY',año:'2025',sub:'Two consulting offices and a startup.',a:'#1f9d6b',
  fotos:[['fotos/mias/accenture_submarino.webp','The S-81 submarine, Accenture'],['fotos/mias/bcg_oficina.png','BCG, Madrid']],
  h:[['Accenture: digital transformation in shipbuilding.','Summer 2025',0],['BCG, Visiting Associate in Private Equity: designed a 100K+ product web scraper end to end and helped with the pricing strategy.','Summer 2026',1],["Laborai, Founder's Associate: helping with Laia, an agentic system that gives savings recommendations and useful advice based on tax data.",'Since Sep 2026',0]]},
 {id:'babyvc',n:'Baby VC',nombre:'Baby VC',fase:'MAR 2026 — TODAY',año:'2026',sub:'A square with a stage and a half-built rocket.',a:'#ff3fa4',
  fotos:[['fotos/babyvc/babyvc_evento_1.jpg','Founders Day, 21 Nov 2026'],['fotos/babyvc/babyvc_bootcamp_1.jpg','A bootcamp session'],['fotos/babyvc/babyvc_evento_2.jpg','Opening Founders Day']],
  h:[['Fellow: a 10-week venture capital bootcamp.','Mar 2026',0],['Community Lead in Madrid: running the next bootcamp with funds such as Kfund, Adara and Enzo Ventures.','Since Aug 2026',2],['Founders Day: 100+ young builders, founders and investors in one day, with fellows from Madrid, Barcelona and Lisbon.','21 Nov 2026',2]]},
 {id:'startup',n:'My startup',nombre:'Next',fase:'WHAT COMES NEXT',año:'NEXT',sub:'',a:'#eef2ff',futuro:1,
  h:[['The Exponential Fellowship ;)','Next',0],['Stanford MBA','Next',0],['A startup in SF.','Next',0]]},
 {id:'proyectos',n:'Projects',nombre:'Projects',fase:'WHAT I BUILD',sub:'Every boat is a project. The big slipway is empty: “MINE GOES HERE”.',a:'#2ec4b6',
  fotos:[['fotos/proyectos/black_swan.webp','Black Swan','object-position:50% 100%'],['fotos/proyectos/fowl_play.webp','Fowl Play'],['fotos/proyectos/nomad.png','Nomad'],['fotos/proyectos/open_chess.webp','Open Chess','object-position:50% 85%']],
  // El orden es el de los amarres, de izquierda a derecha: del más antiguo al más nuevo. Solo la fecha, sin estado.
  h:[['Black Swan: a daily word game where the rarest valid answer wins. Seven prompts a day, the same for everyone.','Nov 2026',0,'https://cgalvaro.github.io/black-swan/'],
     ['Fowl Play: a daily puzzle. A chicken is loose, and you have to fence it in before it escapes.','Nov 2026',0,'https://cgalvaro.github.io/fowl-play/'],
     ['Nomad: a prototype of an AI agent that takes care of the paperwork of moving to another country.','Dec 2026',0,'https://cgalvaro.github.io/nomad/'],
     ['Open Chess: a chess trainer that works offline, with bots, puzzles, lessons and game review.','Dec 2026',0,'https://cgalvaro.github.io/open-chess/']]},
 {id:'libre',n:'Fun',nombre:'Fun',fase:'OFF THE CLOCK',sub:'A running track, a gym and a lighthouse with a library inside.',a:'#ffb703',
  fotos:[['fotos/recurso/deporte_maraton_madrid.jpg','Madrid Marathon'],['fotos/mias/libros.png','Read lately, and reading now']],
  h:[['First marathon: Madrid.','2026',3],['Gym: 92 kg bench press, on the way to 100.','Bar at 92 %',0],['Reading: mostly historical fiction (Posteguillo, Pérez-Reverte, Sánchez-Garnica, Chicot). Right now, Nexus and No One Works Here.','Library',0]]},
];
export const RUTA: IslaId[]=['estudios','trabajo','babyvc','startup'];   // el orden cronológico, pintado como una derrota punteada

/* ============================== IDIOMA ==============================
   La página se escribe en inglés. El español es un diccionario: clave = texto en inglés. Lo que no está aquí
   (nombres propios, fechas iguales) se queda como está.                                                      */
export const ES: Record<string,string>={
 'TROPHIES':'TROFEOS','ISLANDS':'ISLAS','LOGBOOK':'BITÁCORA','MY STARTUP':'MI STARTUP',
 'Hi, I’m Álvaro. This is my archipelago.':'Hola, soy Álvaro. Esto es mi archipiélago.',
 'An industrial engineer who ended up between consulting, startups and vibe coding. Each island is something I do or something I’m proud of.':'Ingeniero industrial que acabó entre consultoría, startups y vibe coding. Cada isla es algo que hago o de lo que estoy orgulloso.',
 'HEADING: A STARTUP IN SF':'RUMBO: UNA STARTUP EN SF','▶ PRESS TO SET SAIL':'▶ PULSA PARA ZARPAR','OPEN THE LOGBOOK':'ABRE LA BITÁCORA','My whole story in a notebook, handwritten as you read':'Toda mi historia en un cuaderno que se escribe a mano mientras lo lees',
 'SKIP':'SALTAR','SKIP [SPACE]':'SALTAR [ESPACIO]','OPENING THE LOGBOOK...':'ABRIENDO LA BITÁCORA...',
 'MADRID, 2003 — TODAY':'MADRID, 2003 — HOY','UPDATED DEC 2026':'ACTUALIZADO DIC 2026',
 '<kbd>← ↑ ↓ →</kbd> SAIL <kbd>E</kbd> GO TO ISLAND <kbd>B</kbd> LOGBOOK':'<kbd>← ↑ ↓ →</kbd> NAVEGAR <kbd>E</kbd> IR A LA ISLA <kbd>B</kbd> BITÁCORA',
 'TAP THE SEA TO SAIL':'TOCA EL MAR PARA NAVEGAR',
 // islas
 'Studies':'Estudios','ICAI in Madrid and a year in Boston.':'ICAI en Madrid y un año en Boston.',
 'Scaffold pores under the microscope, thesis, 2025':'Los poros del scaffold, al microscopio, TFG, 2025',
 'ICAI, Madrid: Industrial Engineering and Business Administration at the same time, then the MSc in Industrial Engineering.':'ICAI, Madrid: Ingeniería Industrial y ADE a la vez, y después el Máster en Ingeniería Industrial.',
 'A full year at Boston University, with three consulting and finance clubs.':'Año completo en Boston University, con tres clubes de consultoría y finanzas.',
 'Excellence Scholarship from the Madrid regional government, three years running.':'Beca de Excelencia de la Comunidad de Madrid, tres años seguidos.','2024, 2025 and 2026':'2024, 2025 y 2026',
 'Research: 3D-printed porous scaffolds for bone regeneration, tested up to one million cycles.':'Investigación: scaffolds porosos impresos en 3D para regenerar hueso, ensayados hasta un millón de ciclos.','Thesis, Jun 2025':'TFG, jun 2025',
 'Work':'Trabajo','2025 — TODAY':'2025 — HOY','Two consulting offices and a startup.':'Dos oficinas de consultoría y una startup.',
 'The S-81 submarine, Accenture':'El submarino S-81, Accenture','A shared office':'Una oficina compartida',
 'Accenture: digital transformation in shipbuilding.':'Accenture: transformación digital en el sector naval.','Summer 2025':'Verano de 2025',
 'BCG, Visiting Associate in Private Equity: designed a 100K+ product web scraper end to end and helped with the pricing strategy.':'BCG, Visiting Associate en Private Equity: diseñé de principio a fin un web scraper de más de 100.000 productos y ayudé con la estrategia de pricing.','Summer 2026':'Verano de 2026',
 "Laborai, Founder's Associate: helping with Laia, an agentic system that gives savings recommendations and useful advice based on tax data.":"Laborai, Founder's Associate: ayudo con Laia, un sistema agéntico que da recomendaciones de ahorro y consejos útiles a partir de datos fiscales.",'Since Sep 2026':'Desde sep 2026',
 'MAR 2026 — TODAY':'MAR 2026 — HOY','A square with a stage and a half-built rocket.':'Una plaza con escenario y un cohete a medias.',
 'Founders Day, 21 Nov 2026':'Founders Day, 21 nov 2026','A bootcamp session':'Una sesión del bootcamp','Opening Founders Day':'Abriendo el Founders Day',
 'Fellow: a 10-week venture capital bootcamp.':'Fellow: bootcamp de venture capital de 10 semanas.',
 'Community Lead in Madrid: running the next bootcamp with funds such as Kfund, Adara and Enzo Ventures.':'Community Lead en Madrid: organizo el bootcamp siguiente con fondos como Kfund, Adara y Enzo Ventures.','Since Aug 2026':'Desde ago 2026',
 'Founders Day: 100+ young builders, founders and investors in one day, with fellows from Madrid, Barcelona and Lisbon.':'Founders Day: más de 100 jóvenes, founders e inversores en un día, con fellows de Madrid, Barcelona y Lisboa.','21 Nov 2026':'21 nov 2026',
 'My startup':'Mi startup','WHAT COMES NEXT':'LO QUE VIENE','A startup in SF.':'Una startup en SF.',
 'WHAT I BUILD':'LO QUE CONSTRUYO','Every boat is a project. The big slipway is empty: “MINE GOES HERE”.':'Cada barco es un proyecto. La grada grande está libre: «AQUÍ VA LA MÍA».',
 'Black Swan: a daily word game where the rarest valid answer wins. Seven prompts a day, the same for everyone.':'Black Swan: juego diario de palabras en el que gana la respuesta válida más rara. Siete preguntas al día, las mismas para todos.',
 'Fowl Play: a daily puzzle. A chicken is loose, and you have to fence it in before it escapes.':'Fowl Play: un puzle diario. Se ha escapado una gallina y hay que encerrarla antes de que se vaya.',
 'Nomad: a prototype of an AI agent that takes care of the paperwork of moving to another country.':'Nomad: prototipo de un agente de IA que se encarga del papeleo de mudarse a otro país.',
 'Open Chess: a chess trainer that works offline, with bots, puzzles, lessons and game review.':'Open Chess: entrenador de ajedrez que funciona sin conexión, con bots, puzles, lecciones y repaso de partidas.',
 'Dec 2026':'Dic 2026','Date pending':'Fecha pendiente',
 'OFF THE CLOCK':'FUERA DE HORAS','A running track, a gym and a lighthouse with a library inside.':'Una pista de atletismo, un gimnasio y un faro con biblioteca dentro.',
 'Madrid Marathon':'Maratón de Madrid','Read lately, and reading now':'Leídos hace poco, y los que leo ahora',
 'First marathon: Madrid.':'Primer maratón: Madrid.','Gym: 92 kg bench press, on the way to 100.':'Gimnasio: 92 kg en press de banca, camino de los 100.','Bar at 92 %':'Barra al 92 %',
 'Reading: mostly historical fiction (Posteguillo, Pérez-Reverte, Sánchez-Garnica, Chicot). Right now, Nexus and No One Works Here.':'Lectura: sobre todo novela histórica (Posteguillo, Pérez-Reverte, Sánchez-Garnica, Chicot). Ahora, Nexus y No One Works Here.','Library':'Biblioteca',
 // trofeos
 'Full-time offer from BCG after the 2026 internship':'Oferta de incorporación en BCG tras las prácticas de 2026',
 'baby vc: from fellow to Community Lead in six months; a 100+ person event':'baby vc: de fellow a Community Lead en seis meses; evento de 100+',
 'First marathon, Madrid 2026':'Primer maratón, Madrid 2026','A year at Boston University':'Año en Boston University',
 'Excellence Scholarship from the Madrid region, three times':'Beca de Excelencia de la Comunidad de Madrid ×3',
 // interfaz
 'ISLAND':'ISLA','✓ VISITED':'✓ VISITADA','GO TO ISLAND [E]':'IR A LA ISLA [E]','Its trophies are in the trophy case':'Sus trofeos están en la vitrina','Visited':'Visitada',
 'PHOTOS, TAP TO OPEN':'FOTOS, TOCA PARA ABRIR','PHOTO, TAP TO OPEN':'FOTO, TOCA PARA ABRIR','CLOSE':'CERRAR','Open the photos':'Abrir las fotos',
 'Reach the shore and the island counts as visited':'Llega a la orilla y la isla queda visitada','OPEN ↗':'ABRIR ↗',
 '★ TROPHIES ★':'★ TROFEOS ★','WHAT I’M PROUD OF':'DE QUÉ ESTOY ORGULLOSO','OF':'DE','★ TROPHY ':'★ TROFEO ','ISLAND VISITED: ':'ISLA VISITADA: ',
 'ALL TROPHIES: A SECRET ISLAND HAS APPEARED':'TODOS LOS TROFEOS: HA APARECIDO UNA ISLA SECRETA','Sound comes in phase 4: waves and a tune for each island':'El sonido llega en la fase 4: olas y una melodía por isla',
 // charla
 'TALK [E]':'HABLAR [E]','TAP TO TALK':'TOCA PARA HABLAR','NEXT [E] ▼':'SIGUE [E] ▼','CLOSE [E] ■':'CERRAR [E] ■','TAP FOR NEXT ▼':'TOCA PARA SEGUIR ▼','TAP TO CLOSE ■':'TOCA PARA CERRAR ■','↑↓ [E]':'↑↓ [E]',
 'east':'este','southeast':'sureste','south':'sur','southwest':'suroeste','west':'oeste','northwest':'noroeste','north':'norte','northeast':'noreste',
 // bitácora
 'LOGBOOK: EVERYTHING ON ONE PAGE':'CUADERNO DE BITÁCORA: TODO EN UNA PÁGINA',
 'An industrial engineer who ended up between consulting, startups and vibe coding. <strong>I want to build a startup in San Francisco</strong>; everything on this page is the preparation.':'Ingeniero industrial que acabó entre consultoría, startups y vibe coding. <strong>Quiero montar una startup en San Francisco</strong>; todo lo de esta página es la preparación.',
 '▶ BACK TO SEA':'▶ VOLVER AL MAR','● RIGHT NOW':'● AHORA MISMO','last change 3 h ago, sample':'último cambio hace 3 h, ejemplo','THIS WEEK':'ESTA SEMANA','14 changes in 2 repositories':'14 cambios en 2 repositorios',
 'UPDATED':'ACTUALIZADO','November 2026':'Noviembre de 2026','all content comes from one file':'el contenido sale de un solo fichero',
 'What I do':'Qué hago','What I’m proud of':'De qué estoy orgulloso','What I’m like':'Cómo soy','The archipelago, island by island':'El archipiélago, isla a isla',
 'Finishing the MSc in Industrial Engineering and a BBA at ICAI.':'Termino el Máster en Ingeniería Industrial y ADE en ICAI.',
 'Founder’s Associate at Laborai, a startup that simplifies paperwork with AI. I’m helping with Laia, an agentic system that gives savings recommendations and useful advice based on tax data.':'Founder’s Associate en Laborai, una startup que simplifica trámites con IA. Ayudo con Laia, un sistema agéntico que da recomendaciones de ahorro y consejos útiles a partir de datos fiscales.',
 'Community Lead at baby vc in Madrid.':'Community Lead de baby vc en Madrid.',
 'Building my own things: Black Swan, Fowl Play, Nomad, Open Chess and this archipelago.':'Construyo lo mío: Black Swan, Fowl Play, Nomad, Open Chess y este archipiélago.','Always':'Siempre',
 'I READ A LOT':'LEO MUCHO','Mostly historical fiction: Santiago Posteguillo’s Rome, Arturo Pérez-Reverte, Paloma Sánchez-Garnica, Marcos Chicot.':'Sobre todo novela histórica: la Roma de Santiago Posteguillo, Arturo Pérez-Reverte, Paloma Sánchez-Garnica, Marcos Chicot.',
 'Reading now, on technology and business: <em>Nexus</em> (Yuval Noah Harari) and <em>No One Works Here</em> (Paul Cheek).':'Ahora leo, sobre tecnología y empresa: <em>Nexus</em> (Yuval Noah Harari) y <em>No One Works Here</em> (Paul Cheek).',
 'MARATHON':'MARATÓN','GYM':'GIMNASIO','READING':'LECTURA','HOUSE MUSIC':'MÚSICA HOUSE','TV SERIES':'SERIES','BBQ PIZZA':'PIZZA BARBACOA',
};
export let idioma='en';try{idioma=localStorage.getItem('idioma')==='es'?'es':'en'}catch(e){}
export function fijarIdioma(c:string){idioma=c;try{localStorage.setItem('idioma',c)}catch(e){}}
export const L=(x:string):string=>idioma==='es'&&ES[x]||x;
export const D=(t:string[]):string=>t[idioma==='es'?1:0];   // texto doble [inglés, español]

// Álvaro en persona te recibe en cada isla y te lleva andando a cada sitio. Habla en primera persona, con frases
// llanas, y explica lo que alguien de fuera no tiene por qué saber (qué es ICAI, BCG, private equity…). Lo que cuenta
// de sí mismo son los hitos de la isla, con los mismos datos. Cada «sitio» es un objeto de la isla (FOCOS).
// [inglés, español]
export const GUIA: Record<string,Guion>={
 estudios:{
  hola:[['Hey, welcome! I’m Álvaro.','¡Hola, bienvenido! Soy Álvaro.'],
        ['This is where I studied. Where do you want to start?','Aquí es donde he estudiado. ¿Por dónde empezamos?']],
  temas:[
   {q:['The campus','El campus'],h:0,r:[
     ['This is ICAI, the engineering school of Comillas Pontifical University, in Madrid.','Esto es ICAI, la escuela de ingeniería de la Universidad Pontificia Comillas, en Madrid.'],
     ['I started here in 2021, doing Industrial Engineering and Business Administration at the same time.','Empecé aquí en 2021, con Ingeniería Industrial y ADE a la vez.'],
     ['I did both because I like how engineers think, but I also wanted to know how a company works.','Hice las dos porque me gusta cómo piensa un ingeniero, pero también quería saber cómo funciona una empresa.'],
     ['Now I’m finishing the master’s in Industrial Engineering. I’ll be done in 2027.','Ahora estoy terminando el Máster en Ingeniería Industrial. Acabo en 2027.']]},
   {q:['The stone chapel','La capilla de piedra'],h:1,r:[
     ['This one is Boston University. I spent the 2024–2025 academic year there.','Esto es Boston University. Pasé allí el curso 2024-2025.'],
     ['I wanted to get out of my comfort zone, and a year on another continent does that.','Quería salir de mi zona de confort, y un año en otro continente lo consigue.'],
     ['While I was there I joined three student clubs about consulting and finance.','Mientras estuve allí me apunté a tres clubes de estudiantes de consultoría y finanzas.']]},
   {q:['The gold flag','La bandera dorada'],h:2,r:[
     ['The Madrid regional government gave me its Excellence Scholarship, which goes to students with the best grades.','La Comunidad de Madrid me dio su Beca de Excelencia, que se da a los alumnos con mejores notas.'],
     ['I got it in 2024, 2025 and 2026.','Me la dieron en 2024, en 2025 y en 2026.']]},
   {q:['The little lab','El laboratorio'],h:3,r:[
     ['Here’s where I did my bachelor’s thesis.','Aquí hice mi TFG.'],
     ['I worked on 3D-printed scaffolds, small porous structures that help bone grow back.','Trabajé con scaffolds impresos en 3D, unas estructuras porosas que ayudan a que el hueso vuelva a crecer.'],
     ['We tested them up to a million load cycles. There are photos of the pores if you’re curious.','Los ensayamos hasta un millón de ciclos de carga. Hay fotos de los poros, por si te pica la curiosidad.'],
     ['The best part was knowing it could help a real patient one day.','Lo mejor era saber que algún día podía ayudar a un paciente de verdad.']]}]},
 trabajo:{
  hola:[['Welcome to the work island.','Bienvenido a la isla del trabajo.'],
        ['Each building is a place I’ve worked. Which one do you want to see?','Cada edificio es un sitio donde he trabajado. ¿Cuál quieres ver?']],
  temas:[
   {q:['The purple tower','La torre morada'],h:0,r:[
     ['This is Accenture, a large consulting and technology company.','Esto es Accenture, una consultora grande de tecnología.'],
     ['I worked here in the summer of 2025, on digital transformation for the shipbuilding industry.','Trabajé aquí el verano de 2025, en transformación digital para el sector naval.'],
     ['I came from the lab. I wanted to learn faster and get a wider view of how industry works.','Venía del laboratorio. Quería aprender más rápido y ver la industria con más perspectiva.'],
     ['One of the photos is of the S-81 submarine.','Una de las fotos es del submarino S-81.']]},
   {q:['The office with the green carpet','La oficina de la moqueta verde'],h:1,r:[
     ['This is BCG, a strategy consulting firm. I came because you learn a lot here in very little time.','Esto es BCG, una consultora de estrategia. Vine porque aquí se aprende mucho en muy poco tiempo.'],
     ['I did my internship here in the summer of 2026, in the Private Equity team, which works with investment funds that buy companies.','Hice aquí mis prácticas el verano de 2026, en el equipo de Private Equity, que trabaja con fondos de inversión que compran empresas.'],
     ['I built a tool that collected data on more than 100,000 products online, and I helped with the pricing strategy.','Hice una herramienta que recogía datos de más de 100.000 productos en internet, y ayudé con la estrategia de precios.'],
     ['When the summer ended they offered me a full-time job.','Al acabar el verano me ofrecieron quedarme.']]},
   {q:['The greenhouse','El invernadero'],h:2,r:[
     ['This is Laborai, a startup that uses AI to make paperwork easier.','Esto es Laborai, una startup que usa IA para hacer más fáciles los trámites.'],
     ['I joined in September 2026 as Founder’s Associate, working directly with the founders. It’s where I work now.','Entré en septiembre de 2026 como Founder’s Associate, trabajando directamente con los fundadores. Es donde trabajo ahora.'],
     ['If I want to start a company, the first step is to be next to someone who’s building one.','Si quiero montar una startup, el primer paso es estar al lado de alguien que la está construyendo.'],
     ['I’m helping with Laia, an agentic system. It looks at tax data and gives savings recommendations and useful advice.','Estoy ayudando con Laia, un sistema agéntico. Mira los datos fiscales y da recomendaciones de ahorro y consejos útiles.']]}]},
 babyvc:{
  hola:[['This is Baby VC.','Esto es Baby VC.'],
        ['It’s a community for young people who want to learn how startups and venture capital work. Have a look around.','Es una comunidad para gente joven que quiere aprender cómo funcionan las startups y el venture capital. Echa un vistazo.']],
  temas:[
   {q:['The rocket','El cohete'],h:0,r:[
     ['I joined in March 2026 as a fellow.','Entré en marzo de 2026 como fellow.'],
     ['I wanted to be close to the people who start companies from zero, and see how they do it.','Quería estar cerca de la gente que monta empresas desde cero y ver cómo lo hace.'],
     ['It was a 10-week bootcamp to learn about venture capital, the funds that invest in startups.','Era un bootcamp de 10 semanas para aprender sobre venture capital, los fondos que invierten en startups.']]},
   {q:['The string of lights','Las bombillas'],h:1,r:[
     ['Since August 2026 I’ve been Community Lead in Madrid.','Desde agosto de 2026 soy Community Lead en Madrid.'],
     ['I help with the next bootcamp, which has funds like Kfund, Adara and Enzo Ventures taking part.','Echo una mano con el siguiente bootcamp, en el que participan fondos como Kfund, Adara y Enzo Ventures.'],
     ['There’s a lot of talent here, and I like helping those people find each other early.','Aquí hay mucho talento, y me gusta ayudar a que esa gente se encuentre pronto.']]},
   {q:['The stage','El escenario'],h:2,r:[
     ['This stage is for Founders Day, which was on 21 November 2026.','Este escenario es del Founders Day, que fue el 21 de noviembre de 2026.'],
     ['Over 100 young builders, founders and investors came, with fellows from Madrid, Barcelona and Lisbon.','Vinieron más de 100 jóvenes, founders e inversores, con fellows de Madrid, Barcelona y Lisboa.']]}]},
 startup:{
  hola:[['You made it through the fog.','Has conseguido cruzar la niebla.'],
        ['Nothing has been built on this island yet. It’s for the company I want to start.','En esta isla todavía no hay nada construido. Es para la empresa que quiero montar.']],
  temas:[
   {q:['The scaffolding','Los andamios'],h:0,r:[
     ['First, The Exponential Fellowship. It takes people from Spain to work at startups in the US.','Primero, The Exponential Fellowship, que lleva a gente de España a trabajar en startups de Estados Unidos.'],
     ['I want to get in because being around people that good will push me to dream beyond what I can see today.','Quiero entrar porque rodearme de gente tan buena me empujará a soñar más allá de lo que puedo ver ahora.']]},
   {q:['The sandstone arches','Los arcos de arenisca'],h:1,r:[
     ['After that, a Stanford MBA.','Después, un MBA en Stanford.'],
     ['I’d like to find a co-founder there, and a network I don’t have yet.','Allí me gustaría encontrar un cofundador y una red de gente que todavía no tengo.']]},
   {q:['The blank flag','La bandera en blanco'],h:2,r:[
     ['I want to build a startup in San Francisco, close to investors and other founders.','Quiero montar una startup en San Francisco, cerca de inversores y de otros founders.'],
     ['We only get one life, and I want to have as much impact as I can. Technology can change the lives of millions.','Solo tenemos una vida y quiero tener el máximo impacto posible. La tecnología puede cambiar la vida de millones de personas.'],
     ['The flag is still blank because it doesn’t have a name yet.','La bandera sigue en blanco porque todavía no tiene nombre.']]}]},
 proyectos:{
  hola:[['This is my shipyard. Each boat is a project I’ve built on my own.','Este es mi astillero. Cada barco es un proyecto que he hecho por mi cuenta.'],
        ['I like experimenting with code, and what I learn here will help me in more serious projects.','Me gusta experimentar con código, y lo que aprendo aquí me servirá para proyectos más serios.'],
        ['I’m keeping the big empty slipway for my company. Which boat do you want to see?','La grada grande que está vacía la guardo para mi empresa. ¿Qué barco quieres ver?']],
  temas:[
   {q:['Black Swan','Black Swan'],h:0,r:[
     ['The one with black sails is Black Swan, a word game you can play once a day.','El de las velas negras es Black Swan, un juego de palabras al que se juega una vez al día.'],
     ['There are seven prompts each day, the same for everyone, and the rarest valid answer wins.','Cada día hay siete preguntas, las mismas para todos, y gana la respuesta válida más rara.']]},
   {q:['Fowl Play','Fowl Play'],h:1,r:[
     ['This is Fowl Play. A chicken has got loose.','Este es Fowl Play. Se ha escapado una gallina.'],
     ['You put down one fence per turn and try to trap her before she reaches the edge. There’s a new puzzle every day.','Pones una valla por turno e intentas encerrarla antes de que llegue al borde. Hay un puzle nuevo cada día.']]},
   {q:['Nomad','Nomad'],h:2,r:[
     ['This is Nomad. Moving to another country means a lot of paperwork, so I made a prototype of an AI agent that helps with it.','Este es Nomad. Mudarse a otro país es mucho papeleo, así que hice un prototipo de agente de IA que ayuda con eso.'],
     ['It puts the paperwork in order and prepares the forms. Nothing is sent until you say so.','Ordena los trámites y prepara los formularios. No se envía nada hasta que tú lo dices.']]},
   {q:['Open Chess','Open Chess'],h:3,r:[
     ['This is Open Chess, a chess trainer that works without an internet connection.','Este es Open Chess, un entrenador de ajedrez que funciona sin conexión.'],
     ['It has bots to play against, puzzles, lessons and a tool to review your games.','Tiene bots para jugar, puzles, lecciones y una herramienta para repasar tus partidas.']]}]},
 libre:{
  hola:[['This is where I spend my free time.','Aquí es donde paso mi tiempo libre.'],
        ['What do you want to see?','¿Qué quieres ver?']],
  temas:[
   {q:['The running track','La pista'],h:0,r:[
     ['I ran my first marathon in Madrid in 2026. It’s one of the trophies in the case.','Corrí mi primer maratón en Madrid, en 2026. Está entre los trofeos de la vitrina.'],
     ['I’d never thought I could do it. Now it reminds me that if I want to, I can.','Nunca había pensado que podía hacerlo. Ahora me recuerda que, si quiero, puedo.']]},
   {q:['The gym','El gimnasio'],h:1,r:[
     ['This is where I train. It keeps me disciplined.','Aquí entreno. Me da disciplina.'],
     ['My bench press is at 92 kg and I’m working towards 100.','Estoy en 92 kg en press de banca y voy a por los 100.']]},
   {q:['The lighthouse','El faro'],h:2,r:[
     ['The lighthouse has a library inside.','El faro tiene una biblioteca dentro.'],
     ['I mostly read historical fiction, like Posteguillo, Pérez-Reverte, Sánchez-Garnica and Chicot.','Leo sobre todo novela histórica, como Posteguillo, Pérez-Reverte, Sánchez-Garnica y Chicot.'],
     ['At the moment I’m reading Nexus and No One Works Here.','Ahora mismo estoy leyendo Nexus y No One Works Here.']]}]},
};
export const CHARLA_COMUN={
 rol:['ÁLVARO','ÁLVARO'],
 otra:[['You’re back! Where do you want to go?','¡Has vuelto! ¿Adónde quieres ir?']],
 camino:[['Come, it’s over here.','Ven, es por aquí.'],['Follow me.','Sígueme.'],['It’s this way.','Es por aquí.']],
 vuelta:['I’ll walk you back to the boat.','Te acompaño al barco.'],
 adios:['Back to the boat','Volver al barco'],
 chao:['Thanks for coming. See you!','Gracias por venir. ¡Hasta luego!'],
 mas:['ANYWHERE ELSE?','¿ALGÚN SITIO MÁS?'],pide:['WHERE TO?','¿ADÓNDE VAMOS?'],
 sig:['Next on my route is {x}, to the {d}. Just follow the dotted line.','Lo siguiente en mi ruta es {x}, hacia el {d}. Sigue la línea de puntos.'],
 resto:['You still haven’t been to {x}. It’s to the {d}.','Todavía no has ido a {x}. Está hacia el {d}.'],
 todo:['You’ve seen all the islands. Thanks for visiting!','Ya has visto todas las islas. ¡Gracias por la visita!'],
};
