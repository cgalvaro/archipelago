/* ============================== HABITANTES ==============================
   8 × 12 píxeles cada uno. k contorno, s piel, m boca; el resto de letras, los colores de cada cual.      */
export const PIEL: Record<string,string>={k:'#12122a',s:'#e8b98a',m:'#7a3b2e'};
export const FIGURAS: Record<string,{c:Record<string,string>;px:string[]}>={
 estudios:{c:{h:'#c9ccd6',g:'#22264f',c:'#c8553d',w:'#f1dfb8',p:'#3b2a20',a:'#3df2ff'},px:[   // la profesora, con moño, gafas y un libro
  '...hh...','..hhhh..','.hssssh.','.gkggkg.','.ssssss.','..smms..','.cwccwc.','sccccaaa','s.cccaaa','..pppp..','..p..p..','.kk..kk.']},
 trabajo:{c:{h:'#2a1a12',c:'#22264f',w:'#eef2ff',a:'#1f9d6b',p:'#22264f',b:'#7a4a22'},px:[    // el consultor, con traje y maletín
  '..hhhh..','.hhhhhh.','.hssssh.','.skssks.','.ssssss.','..smms..','.ccwacc.','sccwaccs','s.cccc.s','..pppp.b','..p..pbb','.kk..kk.']},
 babyvc:{c:{h:'#ffd23f',c:'#ff3fa4',w:'#3a1030',a:'#cfd6ff'},px:[                             // la del cohete: casco y llave inglesa
  '..hhhh..','.hhhhhh.','hhhhhhhh','.skssks.','.ssssss.','..smms..','.cwccwca','scccccca','s.cccc.a','..cccc..','..c..c..','.kk..kk.']},
 startup:{c:{h:'#8fa8ff',d:'#5a7df2',a:'#ffd23f'},px:[                                         // el vigía: capa y catalejo
  '..hhhh..','.hhhhhh.','hhsssshh','hskssksh','hhsssshh','.hsmmsh.','.hdhhdh.','shhhhhaa','shhhhhh.','.hhhhhh.','.dhhhhd.','.kk..kk.']},
 proyectos:{c:{h:'#2ec4b6',b:'#7a4a22',c:'#d8a15c',p:'#1f4d8f',x:'#cfd6ff',a:'#5b3b1c'},px:[   // el carpintero: pañuelo, barba y martillo
  '..hhhh..','.hhhhhhh','.hssssh.','.skssks.','.sbbbbs.','..bmmb..','.cpccpcx','scppppca','s.pppp.a','..pppp..','..p..p..','.kk..kk.']},
 alvaro:{c:{h:'#2a1a12',c:'#1b2a6b',w:'#eef2ff',p:'#3d5a8a'},px:[                                // Álvaro: chaqueta azul y vaqueros
  '..hhhh..','.hhhhhh.','.hssssh.','.skssks.','.ssssss.','..smms..','.cwwwwc.','scwwwwcs','s.cccc.s','..pppp..','..p..p..','.kk..kk.']},
 visitante:{c:{w:'#eef2ff',y:'#ffd23f',h:'#7a4a22',c:'#2a3aa8',p:'#22264f'},px:[                   // tú: un marinero con gorra
  '..wwww..','.wwyyww.','.hssssh.','.skssks.','.ssssss.','..smms..','.cwcwcw.','scwcwcws','s.wcwc.s','..pppp..','..p..p..','.kk..kk.']},
 libre:{c:{h:'#22264f',w:'#eef2ff',g:'#c9ccd6',c:'#ffd23f',p:'#22264f',a:'#ff9f1c'},px:[      // el farero: gorra, barba blanca y farol
  '.hhhhhh.','hwwwwwwh','.gssssg.','.skssks.','.swwwws.','..wmmw..','.cccccc.','sccccccs','s.cccc.a','..cccc.a','..p..p..','.kk..kk.']},
};
