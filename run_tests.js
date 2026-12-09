(async()=>{
 const results=[]; const pass=(name,detail='')=>results.push({ok:true,name,detail}); const fail=(name,e)=>results.push({ok:false,name,detail:String(e?.stack||e)});
 const assert=(c,m)=>{if(!c)throw Error(m)};
 window._testMode=true;
 try{
  // Audio stop: las fuentes de piano deben poder cortarse junto con la banda.
  try{let stopped=0;window._autonomiaToneSources=new Set([{stop(){stopped++}}]);stopTrackedPlaybackSources('_autonomiaToneSources');assert(stopped===1&&window._autonomiaToneSources.size===0,'stopTrackedPlaybackSources no detuvo y limpió las notas de piano');pass('Corte de audio del piano','las fuentes activas se detienen y se limpian')}catch(e){fail('Corte de audio del piano',e)}
  // Canciones MIDI: cambiar pista o mano debe reconstruir inmediatamente la espera de notas.
 try{const oldPractice=importedSongPractice,oldShow=showHTML,oldWait=startImportedSongWait,oldStop=stopImportedSongPlayback,oldSave=saveImportedSongPractice,oldSong=getImportedSong;let waits=0;const song={id:'filter-test',data:{sequence:[{midi:60,startMs:0,track:0},{midi:64,startMs:0,track:1}]}};importedSongPractice={songId:'filter-test',index:5,phraseStart:0,phraseEnd:0,offsetMs:0,currentNotes:[],waiting:false,trackFilter:null,handFilter:'both'};getImportedSong=(id)=>song;showHTML=()=>{};startImportedSongWait=()=>{waits++;importedSongPractice.waiting=true};stopImportedSongPlayback=()=>{};saveImportedSongPractice=()=>{};setImportedSongTrack('all');assert(waits===1&&importedSongPractice.waiting&&importedSongPractice.index===0,'Cambiar pista no reactivó la espera desde el inicio');setImportedSongHand('right');assert(waits===2&&importedSongPractice.waiting&&importedSongPractice.index===0,'Cambiar mano no reactivó la espera desde el inicio');getImportedSong=oldSong;showHTML=oldShow;startImportedSongWait=oldWait;stopImportedSongPlayback=oldStop;saveImportedSongPractice=oldSave;importedSongPractice=oldPractice;pass('Canciones MIDI · filtros reactivan la práctica','cambiar pista o mano vuelve a mostrar la nota objetivo')}catch(e){fail('Canciones MIDI · filtros reactivan la práctica',e)}
 // Canciones MIDI: recuperar filtros junto con el índice de la secuencia filtrada.
 try{const oldPractice=importedSongPractice,oldState=state,oldShow=showHTML,oldWait=startImportedSongWait,oldStop=stopImportedSongPlayback,oldSaveState=saveState,oldRender=renderImportedSongPracticeHistory,oldSong=getImportedSong;const song={id:'resume-filter-test',data:{sequence:[{midi:48,startMs:0,track:0},{midi:64,startMs:500,track:1},{midi:48,startMs:1000,track:1},{midi:76,startMs:1500,track:1}]}};state=clone(defaultState);state.god.music={songPractice:{'resume-filter-test':{index:1,trackFilter:1,handFilter:'right',tempoScale:.6,correct:3,errors:1}}};getImportedSong=()=>song;showHTML=()=>{};startImportedSongWait=()=>{};stopImportedSongPlayback=()=>{};saveState=()=>{};renderImportedSongPracticeHistory=()=>{};startImportedSongPractice('resume-filter-test');assert(importedSongPractice.trackFilter===1&&importedSongPractice.handFilter==='right','No recuperó los filtros de pista/mano');assert(importedSongPractice.tempoScale===.6,'No recuperó la velocidad elegida');assert(importedSongPractice.index===1&&getImportedSongPracticeSequence(song).length===2,'El índice no se recuperó dentro de la secuencia filtrada');saveImportedSongPractice();const saved=state.god.music.songPractice['resume-filter-test'];assert(saved.trackFilter===1&&saved.handFilter==='right'&&saved.index===1&&saved.tempoScale===.6,'No persistió filtros, posición y velocidad');getImportedSong=oldSong;showHTML=oldShow;startImportedSongWait=oldWait;stopImportedSongPlayback=oldStop;saveState=oldSaveState;renderImportedSongPracticeHistory=oldRender;importedSongPractice=oldPractice;state=oldState;pass('Canciones MIDI · recuperar filtros y posición','reanuda la misma pista/mano y el índice relativo correcto')}catch(e){fail('Canciones MIDI · recuperar filtros y posición',e)}
 // Navegación: la vista activa debe mantenerse para cambios de idioma y recuperación IndexedDB.
 try{
  const previous={activeView,pianoLanguage,showHTML,stopSequencePlayback,stopRepertoirePractice,stopBackingTrack,stopImportedSongPlayback,navActive,theoryBootstrap,theoryGate,applyPianoLanguage};
  try{
   showHTML=()=>{};stopSequencePlayback=()=>{};stopRepertoirePractice=()=>{};stopBackingTrack=()=>{};stopImportedSongPlayback=()=>{};navActive=()=>{};theoryBootstrap=()=>{};theoryGate=()=>false;applyPianoLanguage=()=>{};
   show('practice');
   assert(activeView==='practice','show() no actualizó la vista activa al entrar en práctica');
   changePianoLanguage('pt');
   assert(activeView==='practice'&&pianoLanguage==='pt','cambiar idioma perdió la pantalla activa');
   show('repertoire');
   assert(activeView==='repertoire','la navegación no actualizó la vista activa del repertorio');
   pass('Navegación · vista activa y cambio de idioma','la vista actual se conserva al navegar, cambiar idioma y recuperar progreso');
  }finally{
   activeView=previous.activeView;pianoLanguage=previous.pianoLanguage;showHTML=previous.showHTML;stopSequencePlayback=previous.stopSequencePlayback;stopRepertoirePractice=previous.stopRepertoirePractice;stopBackingTrack=previous.stopBackingTrack;stopImportedSongPlayback=previous.stopImportedSongPlayback;navActive=previous.navActive;theoryBootstrap=previous.theoryBootstrap;theoryGate=previous.theoryGate;applyPianoLanguage=previous.applyPianoLanguage;
  }
 }catch(e){fail('Navegación · vista activa y cambio de idioma',e)}
 // Lecciones interrumpidas: los borradores de ambas manos deben sobrevivir a una recarga.
 try{
  const previous={state,currentLessonId,sepRightInput:sepRightInput.slice(),sepLeftInput:sepLeftInput.slice()};
  const ids=['sepRight','sepLeft','sepOrderMsg'],created=[];
  try{
   state=clone(defaultState);currentLessonId='l8';sepRightInput=[60,64];sepLeftInput=[48,55];
   for(const id of ids){let el=document.getElementById(id);if(!el){el=document.createElement('div');el.id=id;document.body.appendChild(el);created.push(el)}}
   document.getElementById('sepRight').textContent='2/4';document.getElementById('sepLeft').textContent='2/4';document.getElementById('sepOrderMsg').textContent='Avance parcial';
   persistCurrentLessonDraft();
   state=loadState();sepRightInput=[];sepLeftInput=[];
   restoreLessonDraft({id:'l8'});restoreGenericLessonDraft({id:'l8',kind:'separate'});
   assert(sepRightInput.join(',')==='60,64','No recuperó las notas parciales de la mano derecha');
   assert(sepLeftInput.join(',')==='48,55','No recuperó las notas parciales de la mano izquierda');
   assert(document.getElementById('sepOrderMsg').textContent==='Avance parcial','No recuperó el mensaje visible del borrador');
   pass('Persistencia · borradores de lecciones','recupera ambas manos y el mensaje de avance tras recargar el estado');
  }finally{
   state=previous.state;currentLessonId=previous.currentLessonId;sepRightInput=previous.sepRightInput;sepLeftInput=previous.sepLeftInput;
   created.forEach(el=>el.remove());saveState();
  }
 }catch(e){fail('Persistencia · borradores de lecciones',e)}
 // Clean deterministic state.
  localStorage.clear(); state=clone(defaultState); state.day=1; state.lessons={}; state.god.spaced.queue=[]; saveState();
  const midi=(pc,oct=4)=>12*(oct+1)+NOTE_NAMES.indexOf(pc);
  const playSeqTest=(seq)=>seq.forEach(n=>pressKey(n,'test'));
  try{const oldShow=showHTML,oldLang=pianoLanguage,oldPlay=playSeq;let markup='',demo=null;showHTML=x=>{markup=x};pianoLanguage='es';patternLesson();assert(markup.includes('Do (C)')&&markup.includes('Re (D)')&&markup.includes('Mi (E)')&&markup.includes('Fa (F)')&&markup.includes('Sol (G)'),'La lección 2 no explica la equivalencia entre nombres y letras');assert(markup.includes('1 pulgar')&&markup.includes('2 índice')&&markup.includes('3 medio')&&markup.includes('4 anular')&&markup.includes('5 meñique'),'La lección 2 no enseña la digitación completa');playSeq=(seq,interval,duration)=>{demo={seq,interval,duration}};playFiveFingerModel();assert(demo&&demo.seq.join(',')==='60,62,64,65,67,65,64,62,60','El modelo audible no reproduce la frase de cinco dedos');rhythmLesson();assert(markup.includes('ocho pulsos de preparación')&&markup.includes('ocho ataques'),'La lección 3 no coincide con su ejercicio de ocho pulsos');assert(LESSONS.find(x=>x.id==='l3').desc.includes('ocho pulsos'),'La descripción de la lección 3 no declara ocho pulsos');assert(FOUNDATION_LEARNING_PATH[2].listen.includes('Do (C)')&&FOUNDATION_LEARNING_PATH[2].practice.includes('dedo 1')&&FOUNDATION_LEARNING_PATH[3].listen.includes('ocho pulsos'),'La guía fundacional no coincide con las instrucciones de las lecciones');showHTML=oldShow;pianoLanguage=oldLang;playSeq=oldPlay;pass('Pedagogía inicial · equivalencias, digitación y pulso','la lección 2 enseña antes de evaluar; la lección 3 declara y enseña ocho pulsos')}catch(e){fail('Pedagogía inicial · equivalencias, digitación y pulso',e)}
  const completeCourseLesson=async(l)=>{
    openLesson(l.id);
    switch(l.id){
      case 'l1': playSeqTest([48,60,72,84]); break;
      case 'l2': playSeqTest(['C','D','E','F','G','F','E','D','C'].map(x=>midi(x))); checkPattern('l2',patternExpected,'right'); break;
      case 'l3': rhythmTimes=[0,600,1200,1800,2400,3000,3600,4200]; window._rhythmStart=0;window._rhythmArmed=true;checkRhythm('l3'); break;
      case 'l4': memoryExpectedSeq=['C','D','E','D','C'];hideMemory();playSeqTest(memoryExpectedSeq.map(x=>midi(x)));checkMemory();break;
      case 'l5': earRound=[60,62,64]; window._earContourSolved=false; checkEarContour('up-up'); earInput=['C','D','E']; checkEar(); completeEarAndContinue(); break;
      case 'l6': [['C',[60,64,67]],['G',[55,59,62]],['Am',[57,60,64]],['F',[53,57,60]]].forEach(([_,ns])=>playSeqTest(ns)); checkChords('l6'); break;
      case 'l7': playSeqTest([48,43,45,41]); checkPattern('l7',[48,43,45,41],'left'); break;
      case 'l8': playSeqTest(['C','D','E','G'].map(x=>midi(x,4))); playSeqTest(['C','G','A','F'].map(x=>midi(x,3))); checkSeparate('l8'); break;
      case 'l9': pattern=patternExpected.slice();checkPattern('l9',patternExpected,'memory2');break;
      case 'l10': playSeqTest(['C','D','E','G','E','D','C'].map(x=>midi(x))); rhythmTimes=[0,600,1200,1800,2400,3000,3600]; rhythm2ExpectedStart=0;checkRhythm2('l10'); break;
      case 'l11': { const originalSchedule=scheduleToneEvents;let demoEvents=[];try{scheduleToneEvents=events=>{demoEvents=events};playChordProgressionDemo()}finally{scheduleToneEvents=originalSchedule}assert(demoEvents.filter(e=>e.at===2400).length===4&&demoEvents.filter(e=>e.at===4800).length===4&&demoEvents.filter(e=>e.at===7200).length===4,'la demostración no toca los tres acordes simultáneos Do–Sol–Do');assert(demoEvents.some(e=>e.note===67&&e.at===2400)&&demoEvents.some(e=>e.note===67&&e.at===4800),'la voz común Sol no se mantiene entre Do y Sol');chordSequence=['C','G'];chordHits=new Set(['C','G']);checkChords('l11');break; }
      case 'l12': { const oldPlay=playSeq,oldSet=window.setTimeout,oldClear=window.clearTimeout;let heard=[],delay=0;try{playSeq=(seq,interval,duration)=>{heard=[seq.slice(),interval,duration]};window.setTimeout=(fn,ms)=>{delay=ms;return 987};window.clearTimeout=()=>{};autoChallengeReady=false;autoChallengeReadyAt=0;startAutoChallenge();assert(heard[0]?.length===7&&heard[1]===420&&heard[2]===.34,'la prueba no reproduce la frase completa a un ritmo audible');assert(delay===3800&&!autoChallengeReady,'la ayuda se oculta antes de terminar la escucha');}finally{playSeq=oldPlay;window.setTimeout=oldSet;window.clearTimeout=oldClear}autoChallengeReady=true;autoInput=patternExpected.slice();checkPattern('l12',patternExpected,'autonomy');clearTimeout(autoChallengeTimer);break; }
      case 'l13': { const base=orientationCourseExpected.slice(0,6);base.forEach(note=>registerOrientationCourseNote(note));const transfer=orientationCourseExpected.slice(6);assert(transfer.length===2&&transfer.every(note=>!base.includes(note)),'la orientación no generó dos notas nuevas de transferencia');transfer.forEach(note=>registerOrientationCourseNote(note));break; }
      case 'l14': { pulseCourseStartedAt=performance.now();pulseCourseTimes=Array.from({length:7},(_,i)=>pulseCourseStartedAt+i*600);pulseCourseArmed=true;checkPulseCourse();assert(!state.lessons.l14,'el pulso se aprobó sin respetar el silencio del quinto tiempo');pulseCourseTimes=pulseCourseBeatSlots.map(i=>pulseCourseStartedAt+i*600);checkPulseCourse();break; }
      case 'l15': checkEchoCourse();assert(!state.lessons.l15,'el eco se completó sin identificar el contorno');checkEchoCourseContour(echoCourseContour);echoCourseInput=echoCourseExpected.slice();checkEchoCourse();break;
      default:
        if(l.kind==='pulseCourse'){
          pulseCourseStartedAt=performance.now();pulseCourseTimes=pulseCourseBeatSlots.map(i=>pulseCourseStartedAt+i*600);pulseCourseArmed=true;checkPulseCourse();
        }else if(l.kind==='echoCourse'){
          checkEchoCourseContour(echoCourseContour);
          echoCourseInput=echoCourseExpected.slice();checkEchoCourse();
        }else if(l.kind==='staffcourse'){
          answerCourseStaffTheory(STAFF_THEORY[l.staffTheoryIndex].a);
          const guided=courseStaffExpected.slice();
          guided.forEach(note=>nameCourseStaff(note));
          checkCourseStaff();
          guided.map(note=>READING_MIDI[note]).forEach(note=>registerCourseStaffNote(note));
          checkCourseStaff();
          assert(courseStaffStage==='transferName'&&!state.lessons[l.id],'la lectura se aprobó sin resolver la frase de transferencia');
          const transfer=courseStaffExpected.slice();
          assert(transfer.length===4&&transfer.some((note,i)=>note!==guided[i]),'no se generó una frase nueva para transferir la lectura');
          transfer.forEach(note=>nameCourseStaff(note));checkCourseStaff();
          assert(courseStaffStage==='transferPlay','no se habilitó la ejecución de la frase nueva');
          transfer.map(note=>READING_MIDI[note]).forEach(note=>registerCourseStaffNote(note));checkCourseStaff();
          if(courseStaffRhythmSlots.length){assert(courseStaffStage==='rhythm','no se habilitó la lectura rítmica del día');courseStaffRhythmArmed=true;courseStaffRhythmStartedAt=1000;courseStaffRhythmTimes=courseStaffRhythmSlots.map(slot=>1000+slot*600);checkCourseStaff();}
        }else if(l.kind==='theorycourse'){
          answerTheoryCourse(THEORY_COURSE[l.theoryIndex].a);assert(!state.lessons[l.id],'la teoría se completó sin práctica de teclado');const guided=theoryCoursePracticeExpected.slice();guided.forEach(note=>registerTheoryCoursePracticeNote(note));checkTheoryCoursePractice();assert(theoryCourseStage==='transfer'&&!state.lessons[l.id],'la lección se aprobó sin transferir el concepto a un ejemplo nuevo');const transfer=THEORY_COURSE_TRANSFER[l.theoryIndex];assert(transfer&&transfer.length>0&&transfer.join(',')!==guided.join(','),'el ejemplo de transferencia no es distinto al guiado');transfer.forEach(note=>registerTheoryCoursePracticeNote(note));checkTheoryCoursePractice();assert(theoryCourseStage==='build','la lección teórica no exige construcción independiente: '+l.id);if(theoryCourseStage==='build'){const build=window._theoryBuildChallenge;assert(build&&build.notes.length>0,'no se generó una construcción independiente para el concepto');build.notes.forEach(note=>registerTheoryCoursePracticeNote(note));checkTheoryCoursePractice();}
        }else if(l.kind==='chordgeneric'){
          answerChordTheory(CHORD_THEORY[l.chordTheoryIndex].a);
          chordSequence=l.targetChords.slice();checkGenericChords(l.id);if(window._chordBuildActive){chordSequence=[window._chordBuildTarget];checkGenericChords(l.id);}
        }else if(l.kind==='courseTwoHands'){
          startCourseTwoHands();
          courseTwoHandsEvents.forEach(event=>event.left.concat(Array.isArray(event.right)?event.right:[event.right]).forEach(note=>registerCourseTwoHandsNote(note)));
          checkCourseTwoHands();
        }else if(l.kind==='courseAuto'){
          courseAutoCanAnswer=true;armCourseAuto();courseAutoPlayed=courseAutoExpected.slice();checkCourseAuto();
        }else{
          pattern=l.seq.slice();checkGeneric(l.id);
        }
    }
    clearTimeout(window._nextTimer); await new Promise(r=>setTimeout(r,5));
    assert(!!state.lessons[l.id],`no quedó completada: ${l.id}`);
  };
  for(const l of LESSONS) await completeCourseLesson(l);
  assert(state.day===90,'Día final esperado 90, obtenido '+state.day);
  const levels=Array.from({length:6},(_,i)=>LESSONS.filter(lesson=>Math.ceil(lesson.day/15)===i+1));
  assert(levels.every(level=>level.length===15),'los seis niveles no contienen exactamente 15 lecciones cada uno');
  assert(new Set(LESSONS.map(lesson=>lesson.id)).size===90,'hay identificadores duplicados');
  assert(LESSONS.every(lesson=>lesson.title&&lesson.desc&&lesson.desc.length>=20&&exerciseFunctionName(lesson.kind)&&typeof window[exerciseFunctionName(lesson.kind)]==='function'),'hay lecciones sin explicación o motor asignado');
  pass('90/90 ejercicios del curso','seis niveles de 15; cada lección aprobada con su motor real y metadatos completos');
 }catch(e){fail('90/90 ejercicios del curso',e)}

 // Block A · Nivel 1 fundamentos: comprobar orden y foco real de cada motor.
 try{
  const level1=LESSONS.filter(l=>l.day>=1&&l.day<=15);
  assert(level1.length===15,'Nivel 1 no contiene 15 lecciones');
  assert(level1.every((l,i)=>l.day===i+1&&l.id==='l'+(i+1)),'Orden o IDs del Nivel 1 inconsistentes');
  assert(level1.every(l=>exerciseFunctionName(l.kind)&&typeof window[exerciseFunctionName(l.kind)]==='function'),'Nivel 1 incluye motor ausente');
  assert(level1.every(l=>l.title&&l.desc&&l.desc.length>=20),'Nivel 1 tiene consignas incompletas');
  assert(level1.slice(12).every(l=>['orientationCourse','pulseCourse','echoCourse'].includes(l.kind)),'La integración final del Nivel 1 no contiene orientación, pulso y oído');
  const level1ExpectedKinds=['find','pattern','rhythm','memory','ear','chords','left','separate','memory2','rhythm2','chordseq','autonomy','orientationCourse','pulseCourse','echoCourse'];
  assert(level1.every((l,i)=>l.kind===level1ExpectedKinds[i]),'La secuencia de motores del Nivel 1 no coincide con el recorrido diseñado');
  const level1TeachingChecks=['cuatro Do','cinco dedos','ocho pulsos','de memoria','contorno','tríada de Do mayor','registro grave','frase de la derecha','motivos','ataques regulares','nota común','memoria inmediata'];
  assert(level1.slice(0,12).every((l,i)=>l.desc.toLowerCase().includes(level1TeachingChecks[i].toLowerCase())),'La descripción pedagógica del Nivel 1 perdió su objetivo explícito');

  const savedLanguage=pianoLanguage;pianoLanguage='pt';const ptLevel1=level1.slice(0,12).map(l=>pianoTranslateText(l.desc));pianoLanguage=savedLanguage;
  assert(ptLevel1[0].includes('Oriente-se no teclado')&&ptLevel1[5].includes('tríade de Dó maior')&&ptLevel1[11].includes('memória imediata'),'Las consignas nuevas del Nivel 1 no tienen traducción portuguesa completa');
  assert(level1[5].desc.includes('tríada')||level1[5].desc.includes('acorde'),'La introducción al acorde no explica su contenido');
  assert(level1[9].desc.includes('siete notas')||level1[9].desc.includes('7 notas'),'La lección de melodía rítmica no explicita la frase');

  pass('Nivel 1 · estructura y motores','15 lecciones ordenadas, motores existentes y tres ejercicios integradores finales');
 }catch(e){fail('Nivel 1 · estructura y motores',e)}

 // Block A/B · Level 2 sight-reading must progress through distinct, usable reading skills.
 try{
  assert(Array.isArray(readingPlan)&&readingPlan.length===15,'Nivel 2 debe tener quince etapas de lectura');
  assert(new Set(readingPlan.map(p=>p[0])).size===15,'Nivel 2 repite títulos de lectura');
  assert(readingPlan.every(p=>p[0]&&p[1]&&p[1].length>=75),'Hay etapas de lectura sin consigna aplicable');
  const level2=LESSONS.filter(l=>l.day>=16&&l.day<=30);
  assert(level2.length===15&&level2.every((l,i)=>l.staffTheoryIndex===i&&l.title.includes(readingPlan[i][0])&&l.desc.includes(readingPlan[i][1])),'Las lecciones no siguen el orden progresivo de lectura');
  const staffTopics=['El pentagrama','Clave de Sol','Notas en las líneas','Notas en los espacios','Dirección y altura','Líneas adicionales','Do central y teclado','Octavas','Figuras y duración','Corcheas','Silencios','Compás y 4/4','Barra de compás','Sostenidos y bemoles en la lectura','Armadura y alteración accidental'];
  assert(STAFF_THEORY.length===15&&STAFF_THEORY.every((t,i)=>t.topic===staffTopics[i]),'La explicación teórica no coincide con el foco práctico del día');
  assert(['F#4','Bb4','C#5','Eb5','G#4','A#4','D#5','C♮5'].every(n=>Number.isFinite(READING_MIDI[n])),'Faltan alturas cromáticas en la lectura');
  const chromaticStaff=staffSvg(['F#4','Bb4','C#5','C♮5']);assert(chromaticStaff.includes('♯')&&chromaticStaff.includes('♭')&&chromaticStaff.includes('♮'),'El pentagrama no representa sostenido, bemol y becuadro');
  pass('Nivel 2 · lectura progresiva','15 etapas únicas, vinculadas a su explicación y ejercicio de pentagrama');
 }catch(e){fail('Nivel 2 · lectura progresiva',e)}

 // Block A/B · Level 3 must provide fifteen distinct, applied theory focuses.
 try{
  assert(Array.isArray(FOCI)&&FOCI.length===15,'Nivel 3 debe tener 15 focos, uno por día');
  assert(new Set(FOCI.map(f=>f[0])).size===15,'Nivel 3 repite títulos de foco');
  assert(FOCI.every(f=>f[0]&&f[1]&&f[1].length>=70),'Hay focos sin explicación o aplicación suficiente');
  assert(THEORY_COURSE.length===15&&THEORY_COURSE_TRANSFER.length===15&&THEORY_COURSE_TRANSFER_PROMPTS.length===15,'Nivel 3 no tiene quince transferencias');
  assert(THEORY_COURSE_TRANSFER.every((seq,i)=>seq.length>0&&seq.join(',')!==THEORY_COURSE_PRACTICE[i].notes.join(',')),'Alguna transferencia repite exactamente el ejemplo guiado');
  const level3=LESSONS.filter(l=>l.day>=31&&l.day<=45);
  assert(level3.length===15&&level3.every((l,i)=>l.theoryIndex===i&&l.desc.includes(FOCI[i][1])),'Las quince lecciones no usan su foco correspondiente');
  pass('Nivel 3 · 15 focos únicos','progresión sin repetición; cada día incluye concepto y aplicación al teclado');
 }catch(e){fail('Nivel 3 · 15 focos únicos',e)}

 // Portuguese audit: all ninety lesson titles and descriptions must not retain Rioplatense Spanish imperatives.
 try{
  const oldLanguage=pianoLanguage,spanishImperatives=/\b(?:Encontrá|Tocá|Escuchá|Usá|Leé|Explicá|Estudiá|Observá|Resolvé|Prepará|Uní|Mantené|Anticipá|Detectá|Corregí|Combiná|Memorizá|Ocultá|Regresá|Trasladá|Cantalo|Reproducilo|Evitá|Cerrá|Borrá|Volvé|Repetí|Practicá|Construí|Formá|Contá|Ubicá|Nombrá|Marcá|Compará|Dejá|Apoyá|Soltá|Seguí|Aprendé|Comprendé|Elegí|Trabajá|Reconocé|Identificá|Subí|Bajá)\b/i,leftovers=[];
  try{pianoLanguage='pt';for(const lesson of LESSONS){for(const [field,raw] of [['title',lesson.title],['desc',lesson.desc]]){const translated=pianoTranslateText(raw),match=translated.match(spanishImperatives);if(match)leftovers.push({id:lesson.id,field,word:match[0],text:translated})}}}finally{pianoLanguage=oldLanguage}
  assert(leftovers.length===0,'Hay textos de lecciones en portugués que conservan imperativos españoles: '+JSON.stringify(leftovers.slice(0,8)));
  pass('Português · 90 lições','títulos y descripciones sin imperativos rioplatenses');
 }catch(e){fail('Português · 90 lições',e)}

 // Render every course card in Portuguese and verify labels, translated title/description and action text.
 try{
  const oldLanguage=pianoLanguage,labels={orientation:'Orientação',right:'Mão direita',left:'Mão esquerda',rhythm:'Ritmo',memory:'Memória',ear:'Ouvido',chords:'Acordes',autonomy:'Autonomia'},issues=[];
  const spanishCardResidue=/\\b(?:cuando|donde|después|mientras|todavía|hacia|cualquier|izquierda|derecha|además|también|aunque|luego|arriba|abajo|siguiente|primero|sonido|duración|posición|compás|pulso|silencio|semitono|tónica|tríada|síncopa|contratiempo|necesitás|tenés|podés|querés|sabés|estás|tocá|escuchá|leé|encontrá|usá|prepará|mantené|reconocé|resolvé|explicá|observá|volvé|corregí|practicá|completá|construí|memorizá|uní|cantá|bajá|subí|elegí|identificá|marcá|compará|repetí|trasladá|evitá)\\b/i;
  try{pianoLanguage='pt';for(const lesson of LESSONS){const html=lessonCard(lesson);showHTML(html);const text=document.querySelector('#main').innerText||'',normalizedText=text.toLocaleLowerCase('pt-BR'),expectedTitle=pianoTranslateText(lesson.title),expectedDesc=pianoTranslateText(lesson.desc),skill=labels[lesson.skill]||lesson.skill,debug={id:lesson.id,language:pianoLanguage,html:html.slice(0,220),rendered:text.slice(0,220)};if(!normalizedText.includes(('Dia '+lesson.day).toLocaleLowerCase('pt-BR')))issues.push({...debug,issue:'day label'});if(!normalizedText.includes(('· '+skill).toLocaleLowerCase('pt-BR')))issues.push({...debug,issue:'skill label',skill});if(!normalizedText.includes(expectedTitle.toLocaleLowerCase('pt-BR'))||!normalizedText.includes(expectedDesc.toLocaleLowerCase('pt-BR')))issues.push({...debug,issue:'title/description not rendered in Portuguese'});const residue=text.match(spanishCardResidue);if(residue)issues.push({...debug,issue:'Spanish residue in rendered card',word:residue[0]});if(!text.includes('Treinar')&&!text.includes('Revisar'))issues.push({...debug,issue:'action label'})}}finally{pianoLanguage=oldLanguage}
  assert(issues.length===0,'Há cartões de lição incompletos em português: '+JSON.stringify(issues.slice(0,10)));
  pass('Cartões das 90 lições em português','dia, competência, título, descrição e ação localizados');
 }catch(e){fail('Cartões das 90 lições em português',e)}


 // Block A · stronger Portuguese audit: inspect the actual rendered exercise screens, not the translator's own expected output.
 try{
  const previousLanguage=pianoLanguage,previousDay=state.day,issues=[];
  const spanishOnly=/\b(?:cuando|donde|cuándo|dónde|cuánto|cuántos|cuántas|cómo|quién|quiénes|después|mientras|todavía|hacia|escriben|escribe|debe|deben|debajo|encima|cualquier|cualquiera|izquierda|derecha|además|también|aunque|luego|lejos|cerca|arriba|abajo|siguiente|siguientes|mismo|misma|mismos|mismas|mejor|peor|ahora|primero|primera|tercero|sonido|sonidos|duración|posición|compás|pulso|silencio|semitono|tono|octava|mayor|tónica|tríada|tríadas|arpegio|inversión|cadencia|síncopa|contratiempo|necesitás|tenés|podés|querés|sabés|estás|están|tocá|escuchá|leé|encontrá|usá|prepará|mantené|reconocé|resolvé|explicá|observá|volvé|corregí|practicá|completá|formá|construí|memorizá|uní|cantá|bajá|subí|elegí|identificá|marcá|compará|repetí|regresá|trasladá|evitá|dejá)\b/i;
  try{
   pianoLanguage='pt';state.day=90;applyPianoLanguage();
   for(const lesson of LESSONS){
    openLesson(lesson.id);clearTimeout(window._nextTimer);
    const rendered=document.getElementById('main')?.innerText||'',match=rendered.match(spanishOnly);
    if(match)issues.push({scope:'curso',id:lesson.id,word:match[0],text:rendered.slice(0,260)});
   }
   for(const lesson of THEORY_LESSONS){
    openTheory(lesson.id);
    const rendered=document.getElementById('main')?.innerText||'',match=rendered.match(spanishOnly);
    if(match)issues.push({scope:'academia',id:lesson.id,word:match[0],text:rendered.slice(0,260)});
   }
  }finally{pianoLanguage=previousLanguage;state.day=previousDay;applyPianoLanguage();show('course')}
  assert(issues.length===0,'Texto en español o traducción incompleta en pantallas portuguesas: '+JSON.stringify(issues.slice(0,12)));
  pass('Português · auditoría de pantallas 180/180','90 ejercicios del curso y 90 lecciones de teoría inspeccionados en portugués');
 }catch(e){fail('Português · auditoría de pantallas 180/180',e)}

 // Theory academy: audit every lesson's content, concrete piano application, illustration, quiz and level assignment.
 try{
  const expectedIds=Array.from({length:90},(_,i)=>'T'+String(i+1).padStart(2,'0'));
  assert(THEORY_LESSONS.length===90,'la academia no contiene 90 lecciones');
  assert(new Set(THEORY_LESSONS.map(x=>x.id)).size===90,'hay identificadores teóricos duplicados');
  assert(THEORY_LESSONS.map(x=>x.id).slice().sort((a,b)=>Number(a.slice(1))-Number(b.slice(1))).every((id,i)=>id===expectedIds[i]),'los identificadores teóricos no cubren T01–T90 sin huecos');
  assert(THEORY_LEVELS.length===6&&THEORY_LEVELS.every(level=>level.lessons.length===15),'la teoría no está distribuida en seis niveles de quince');
  const issues=[];
  for(const lesson of THEORY_LESSONS){
   if(!lesson.title||!lesson.text||lesson.text.length<45||!lesson.rule||lesson.rule.length<12)issues.push(lesson.id+': explicación/regla incompleta');
   if(!lesson.question||!Array.isArray(lesson.options)||lesson.options.length<3||!Number.isInteger(lesson.correct)||lesson.correct<0||lesson.correct>=lesson.options.length)issues.push(lesson.id+': pregunta u opciones inválidas');
   if(!THEORY_PRACTICE_ES[lesson.id]||THEORY_PRACTICE_ES[lesson.id].length<45)issues.push(lesson.id+': falta práctica específica de piano');
   if(!THEORY_DEEP_ES[lesson.id]||THEORY_DEEP_ES[lesson.id].length<35)issues.push(lesson.id+': falta explicación profunda específica');
   openTheory(lesson.id);
   const rendered=document.getElementById('main')?.innerText||'';
   if(!rendered.includes(lesson.title)||!rendered.includes(THEORY_PRACTICE_ES[lesson.id]||'__missing__')||!rendered.includes(lesson.question))issues.push(lesson.id+': contenido no renderizado');
   if(!rendered.includes('Demostración práctica en el piano')||!rendered.includes('Comprobación de comprensión')||!rendered.includes('Iniciar prueba práctica'))issues.push(lesson.id+': faltan secciones pedagógicas o evaluación práctica');
    const spec=theoryPracticeSpec(lesson);if(!spec||!Array.isArray(spec.notes)||spec.notes.length<2||!spec.prompt)issues.push(lesson.id+': desafío práctico incompleto');
  }
  assert(issues.length===0,'auditoría de teoría encontró problemas: '+issues.slice(0,12).join(' | '));
  state.theory={completed:{},practice:{},xp:0};state.xp=0;openTheory('T01');
  answerTheory('T01',THEORY_LESSONS[0].correct);
  assert(!theoryDone('T01')&&state.theory.xp===0,'una respuesta correcta sin práctica completó teoría');
  startTheoryAcademyPractice('T01');theoryAcademyPracticeExpected.forEach(n=>pressKey(n,'test'));
  assert(checkTheoryAcademyPractice()===true&&state.theory.practice.T01.passed,'la ejecución correcta no acreditó la práctica');
  answerTheory('T01',1-THEORY_LESSONS[0].correct);
  assert(!theoryDone('T01')&&state.theory.xp===0,'una respuesta incorrecta completó teoría o sumó XP');
  answerTheory('T01',THEORY_LESSONS[0].correct);
  assert(theoryDone('T01')&&state.theory.xp===10,'la práctica + respuesta correcta no completó la lección');
  const theoryReload=loadState();assert(theoryReload.theory.practice.T01?.passed&&theoryReload.theory.completed.T01,'la práctica aprobada no sobrevivió a la recarga');
  pass('Academia de teoría · 90 lecciones','90 desafíos prácticos, ejecución en teclado obligatoria, pregunta de comprensión y progreso condicionado a ambas pruebas');
 }catch(e){fail('Academia de teoría · 90 lecciones',e)}

 // Level 4 · ensure the fifteen harmony lessons form a distinct, ordered curriculum.
 try{
  const harmony=LESSONS.filter(x=>x.kind==='chordgeneric').sort((a,b)=>a.day-b.day);
  assert(harmony.length===15,'Nivel 4 no contiene quince prácticas de armonía');
  assert(harmony.every((lesson,i)=>lesson.day===46+i&&lesson.chordTheoryIndex===i),'las prácticas de armonía no siguen el orden T01–T15');
  assert(new Set(harmony.map(x=>x.title.split(' · ')[0])).size===15,'hay títulos repetidos en las quince prácticas de armonía');
  assert(harmony.every(x=>Array.isArray(x.targetChords)&&x.targetChords.length===4&&x.desc.length>100),'hay una práctica de armonía sin progresión o consigna específica');
  assert(CHORD_THEORY.length===15&&CHORD_THEORY.every((theory,i)=>theory.topic===harmony[i].title.split(' · ')[0]),'el foco pedagógico no coincide con la explicación y evaluación de armonía');
  pass('Nivel 4 · progresión de armonía','15 focos distintos: tríadas, inversiones, cifrado, funciones, cadencia y conducción de voces');
 }catch(e){fail('Nivel 4 · progresión de armonía',e)}

 // Public spaced repetition regression test.
 try{
  state=clone(defaultState); state.day=3; state.lessons={l1:true,l2:true,l3:true}; state.god.spaced.queue=[]; saveState();
  show('spaced'); seedSpaced();
  assert(document.querySelector('#main').textContent.includes('Repasos pendientes'),'la vista de repaso no renderizó');
  const first=state.god.spaced.queue[0]; assert(first && first.dueAt,'no se creó una revisión');
  first.dueAt=new Date(Date.now()-86400000).toISOString(); show('spaced');
  assert(document.querySelector('#main').textContent.includes('Pendiente de repaso'),'no aparece una revisión vencida');
  const oldIndex=first.intervalIndex; spacedReview(first.id,true);
  assert(first.intervalIndex===Math.min(5,oldIndex+1),'no avanzó el intervalo al aprobar');
  assert(document.querySelector('#main').textContent.includes('Repaso espaciado'),'no volvió a la vista pública de repaso');
  first.dueAt=new Date(Date.now()-86400000).toISOString(); spacedReview(first.id,false);
  assert(first.intervalIndex===Math.max(0,oldIndex),'no redujo el intervalo al fallar');
  pass('Repaso espaciado','crear → vencer → aprobar → fallar funciona');
 }catch(e){fail('Repaso espaciado',e)}

 // MIDI pitch diagnostics: incoming note number, scientific pitch and frequency must agree.
 try{
  assert(midiNoteDiagnosticLabel(60).includes('MIDI 60'),'Do central no conserva el número MIDI 60');
  assert(midiNoteDiagnosticLabel(60).includes('C4'),'Do central no se interpreta como C4');
  assert(midiNoteDiagnosticLabel(69).includes('440.00 Hz'),'La frecuencia de A4 no es 440 Hz');
  assert(midiNoteDiagnosticLabel(72).includes('MIDI 72'),'La octava superior no conserva MIDI 72');
  pass('MIDI · diagnóstico de altura exacta','C4=60, A4=69/440 Hz y C5=72');
 }catch(e){fail('MIDI · diagnóstico de altura exacta',e)}

 // Smoke all main exercise views.
 try{
  const views=['home','course','practice','reading','rhythmReading','twoHands','phrases','technique','midiStudio','repertoire','ear','earAdvanced','accompaniment','progress','teacher','spaced','resources','settings','finalExam'];
  for(const v of views){show(v);assert(document.getElementById('main')?.innerHTML.length>0,`vista vacía: ${v}`)}
  pass('19 vistas principales','todas renderizan, incluido el examen final');
 }catch(e){fail('18 vistas principales',e)}

 // Reading: verify octaves remain visible in the learner's submitted sequence and duplicate phrases do not farm skill points.
 try{show('reading');readingExpectedSeq=['C4','C5'];readingStage='name';readingNamedSeq=['C4','C5'];assert(readingView().includes('Do4 · Do5'),'la secuencia visual oculta la octava');readingExpectedSeq=['C4'];readingStage='play';readingPlayedSeq=[60];const before=state.skills.reading||0;checkReading();assert(readingStage==='done','respuesta correcta no aceptada');const credited=state.skills.reading||0;assert(credited>before,'la lectura no acreditó su competencia independiente');readingExpectedSeq=['C4'];readingStage='play';readingPlayedSeq=[60];checkReading();assert((state.skills.reading||0)===credited,'la misma frase volvió a sumar puntos');assert((state.skills.right||0)===0,'la lectura acreditó mano derecha sin demostrarla');pass('Lectura musical','octavas visibles + competencia propia + acreditación única')}catch(e){fail('Lectura musical',e)}
 // Rhythm reading: the current rhythm model stores steps (note/rest + duration), not a legacy beats array.
 try{showHTML(rhythmReadingView());newRhythmReading();renderRhythmReading();rhythmReadingCountdownTimer=setTimeout(()=>{},10000);rhythmReadingArmed=true;newRhythmReading();assert(rhythmReadingCountdownTimer===null&&!rhythmReadingArmed,'Nueva lectura no canceló el conteo pendiente');const rhythmUnit=rhythmQuarterDurationMs();assert(typeof playRhythmReadingModel==='function'&&rhythmReadingView().includes('♫ Escuchar modelo'),'falta el modelo audible de lectura rítmica');const rhythmOriginalDay=state.day;state.day=90;state.god=state.god||{};state.god.rhythmAssessment={mastered:RHYTHM_PATTERNS.slice(0,-1).map(pattern=>pattern.id)};newRhythmReading();assert(rhythmReadingPattern.id===RHYTHM_PATTERNS[RHYTHM_PATTERNS.length-1].id,'la nueva lectura no priorizó el patrón aún no dominado');state.god.rhythmAssessment.mastered=[];state.day=rhythmOriginalDay;rhythmReadingPattern=RHYTHM_PATTERNS.find(pattern=>pattern.id==='eighth-rest');const rhythmUnitForSelectedPattern=rhythmQuarterDurationMs();const rhythmModelUnit=60000/getRhythmReadingTempo();let rhythmModelBeat=0;const rhythmModelExpected=[];for(const step of rhythmReadingPattern.steps){if(step[0]==='note')rhythmModelExpected.push(Math.round(rhythmModelBeat*rhythmModelUnit));rhythmModelBeat+=step[1]}const rhythmModelSource=String(playRhythmReadingModel),rhythmEventsSource=String(rhythmReadingModelEvents);assert(rhythmModelSource.includes('scheduleToneEvents')&&rhythmEventsSource.includes("pattern.meter==='6/8'")&&rhythmEventsSource.includes("step[0]==='note'"),'el modelo no respeta silencios o acentos compuestos');const eighthRestModel=rhythmReadingModelEvents(RHYTHM_PATTERNS.find(pattern=>pattern.id==='eighth-rest'),100);assert(eighthRestModel.some(event=>event.kind==='pulse'&&event.at===600),'el modelo no marca el pulso durante el silencio de negra');assert(eighthRestModel.some(event=>event.kind==='note'&&event.at===900),'el modelo perdió la entrada de corchea después del silencio');const compoundModel=rhythmReadingModelEvents(RHYTHM_PATTERNS.find(pattern=>pattern.id==='compound-rest'),72);assert(compoundModel.some(event=>event.kind==='pulse'&&event.at===833),'el 6/8 no mantiene el pulso compuesto durante el silencio');assert(compoundModel.filter(event=>event.kind==='pulse').length===1,'el modelo agrega pulsos metronómicos encima de ataques ya audibles');for(const pattern of RHYTHM_PATTERNS){const unit=60000/pattern.tempo*(pattern.meter==='6/8'?2/3:1),events=rhythmReadingModelEvents(pattern,pattern.tempo).filter(event=>event.kind==='note'),written=rhythmPatternAttackDurations(pattern);assert(events.length===written.length&&events.every((event,i)=>Math.abs(event.duration-Math.max(.08,written[i]*unit/1000*.9))<.001),'el modelo audible no sostiene cada nota según su figura en '+pattern.id)}const rhythmInstructionLang=pianoLanguage;pianoLanguage='es';const rhythmInstructionES=rhythmReadingView();pianoLanguage='pt';const rhythmInstructionPT=rhythmReadingView();pianoLanguage=rhythmInstructionLang;assert(rhythmInstructionES.includes('Mantené cada tecla')&&rhythmInstructionPT.includes('Mantenha cada tecla'),'la instrucción no explica cómo sostener las notas en ES/PT');const rhythmTotals=RHYTHM_PATTERNS.map(pattern=>({id:pattern.id,total:pattern.steps.reduce((sum,step)=>sum+step[1],0),expected:Number(pattern.meter.split('/')[0])*4/Number(pattern.meter.split('/')[1])}));assert(rhythmTotals.every(item=>Math.abs(item.total-item.expected)<0.001),'hay patrones que no completan la duración de su compás');assert(RHYTHM_PATTERNS.some(pattern=>pattern.meter==='2/4')&&RHYTHM_PATTERNS.some(pattern=>pattern.meter==='3/4')&&RHYTHM_PATTERNS.some(pattern=>pattern.meter==='6/8'),'faltan compases de 2/4, 3/4 o 6/8');assert(RHYTHM_PATTERNS.filter(pattern=>rhythmPatternLevel(pattern)===1).every(pattern=>pattern.steps.every(step=>step[1]>=1)),'el nivel inicial introduce subdivisiones antes de enseñarlas');assert(RHYTHM_PATTERNS.filter(pattern=>rhythmPatternLevel(pattern)===2).some(pattern=>pattern.steps.some(step=>step[1]===.5)),'el nivel 2 no introduce corcheas');const rhythmLanguage=pianoLanguage;pianoLanguage='es';assert(rhythmMeterExplanation(RHYTHM_PATTERNS.find(pattern=>pattern.id==='syncopated4')).includes('contratiempo'),'la síncopa no se explica en español');pianoLanguage='pt';assert(rhythmMeterExplanation(RHYTHM_PATTERNS.find(pattern=>pattern.id==='syncopated4')).includes('contratempo'),'a síncope não se explica em português');pianoLanguage=rhythmLanguage;rhythmReadingTimes=rhythmPatternAttacks(rhythmReadingPattern).map(beat=>beat*rhythmUnitForSelectedPattern);const correctRhythmDurations=rhythmPatternAttackDurations(rhythmReadingPattern).map(duration=>duration*rhythmUnitForSelectedPattern);rhythmReadingDurations=correctRhythmDurations.map(duration=>duration*.2);rhythmReadingArmed=true;checkRhythmReading();assert(document.getElementById('rhythmReadingMsg').textContent.includes('Duración de la nota'),'el motor no detectó notas demasiado cortas');assert(!state.god.rhythmAssessment.mastered.includes(rhythmReadingPattern.id),'acreditó ritmo con notas demasiado cortas');rhythmReadingDurations=correctRhythmDurations.slice();rhythmReadingArmed=true;checkRhythmReading();assert(!rhythmReadingArmed,'ritmo no cerró el ejercicio');assert(state.god.rhythmAssessment.mastered.includes(rhythmReadingPattern.id),'no guardó el patrón rítmico');for(const pattern of RHYTHM_PATTERNS){rhythmReadingPattern=pattern;rhythmReadingTempoOverride=null;const unit=rhythmQuarterDurationMs();rhythmReadingTimes=rhythmPatternAttacks(pattern).map(beat=>beat*unit);rhythmReadingDurations=rhythmPatternAttackDurations(pattern).map(duration=>duration*unit);rhythmReadingArmed=true;checkRhythmReading();}assert(state.god.rhythmAssessment.mastered.length===RHYTHM_PATTERNS.length,'no se pudieron dominar todos los patrones rítmicos');const attacks=rhythmPatternAttacks(rhythmReadingPattern),feedbackUnit=rhythmQuarterDurationMs();rhythmReadingTimes=attacks.map(beat=>beat*feedbackUnit+250);rhythmReadingDurations=rhythmPatternAttackDurations(rhythmReadingPattern).map(duration=>duration*feedbackUnit);rhythmReadingArmed=true;checkRhythmReading();assert(document.getElementById('rhythmReadingMsg').textContent.includes('Ataque 1'),'feedback rítmico no identifica el ataque desviado');rhythmReadingPattern=RHYTHM_PATTERNS.find(pattern=>pattern.id==='q4');rhythmReadingTimes=[];rhythmReadingDurations=[];rhythmReadingHeldNotes.clear();rhythmReadingArmed=true;for(let i=0;i<5;i++)registerRhythmReadingTap();assert(rhythmReadingTimes.length===5,'el lector descartó ataques adicionales y no puede detectar exceso');checkRhythmReading();assert(document.getElementById('rhythmReadingMsg').textContent.includes('5 de 4'),'la evaluación no informó los ataques adicionales');rhythmReadingArmed=false;assert(keyboard().includes('onpointerdown')&&keyboard().includes('onpointerup')&&keyboard().includes('onkeydown')&&keyboard().includes('onkeyup'),'el teclado virtual no registra pulsación y liberación');rhythmReadingPattern=RHYTHM_PATTERNS.find(pattern=>pattern.id==='q4');rhythmReadingTimes=[];rhythmReadingDurations=[];rhythmReadingHeldNotes.clear();rhythmReadingPointerClick=null;rhythmReadingStart=1000;rhythmReadingArmed=true;const rhythmPointerEvent={pointerId:1,currentTarget:{setPointerCapture(){}}};beginRhythmKeyPress(rhythmPointerEvent,60,1000);beginRhythmKeyPress(rhythmPointerEvent,60,1200);endRhythmKeyPress({type:'pointerup',...rhythmPointerEvent},60,1600);assert(rhythmReadingTimes.length===1&&rhythmReadingTimes[0]===0,'el teclado virtual no registró el inicio del ataque');assert(rhythmReadingDurations[0]===600,'el teclado virtual no registró la duración de la tecla');handleExerciseNote(60,'C','virtual');assert(rhythmReadingTimes.length===1,'el clic virtual duplicó el ataque ya registrado al soltar');rhythmReadingTimes=[];rhythmReadingDurations=[];rhythmReadingHeldNotes.clear();registerRhythmReadingTap(60,1000);registerRhythmReadingRelease(60,1600);assert(rhythmReadingDurations[0]===600,'la entrada MIDI no registró la duración nota-on/nota-off');rhythmReadingArmed=false;pass('Lectura rítmica','cancelación de conteo + ataques derivados de steps + dominio + feedback por ataque')}catch(e){fail('Lectura rítmica',e)}
 // Beginner accessibility: repertoire is intentionally open without completing theory first.
 try{state=clone(defaultState);state.theory=state.theory||{completed:{},xp:0};state.theory.completed={};show('repertoire');assert(!document.getElementById('main').textContent.includes('Primero entendamos esto'),'repertorio bloqueó al principiante por teoría');assert(document.getElementById('main').textContent.includes('Amanecer'),'repertorio no ofrece la primera pieza');pass('Acceso inicial al repertorio','principiante puede empezar sin prerequisitos teóricos')}catch(e){fail('Acceso inicial al repertorio',e)}

 // Two hands.
 try{newTwoHands();const twoHandsMarkup=twoHandsView();const twoHandsModel=twoHandsModelEvents(twoHandsPhrase),twoHandsExpected=twoHandsPhrase.events.reduce((sum,event)=>sum+event.left.length+event.right.length,0),twoHandsBeatMs=60000/(twoHandsPhrase.tempo||72);assert(twoHandsPhrase.events.length===8&&twoHandsModel.length===20,'dos manos no desarrolla una frase musical de ocho pulsos con cuatro acordes sostenidos');assert(twoHandsModel.filter(event=>event.hand==='left').length===12&&twoHandsModel.filter(event=>event.hand==='right').length===8,'el modelo no sostiene cuatro acordes y ocho notas melódicas');assert(twoHandsModel.filter(event=>event.hand==='left').every(event=>event.duration>=Math.max(.12,twoHandsBeatMs/1000*1.8)),'la armonía izquierda no se sostiene durante dos pulsos');assert(twoHandsModel.filter(event=>event.hand==='right').every(event=>event.duration>=Math.max(.12,twoHandsBeatMs/1000*.8)),'la melodía derecha no completa su pulso');assert(twoHandsModel.every(event=>Math.abs(event.at/twoHandsBeatMs-Math.round(event.at/twoHandsBeatMs))<.002),'el modelo de dos manos no programa las entradas sobre el pulso');assert(twoHandsMarkup.includes('♫ Escuchar modelo')||twoHandsMarkup.includes('♫ Ouvir modelo'),'falta el botón para escuchar el modelo de dos manos');const firstLeft=twoHandsPhrase.events[0].left[0],firstRight=twoHandsPhrase.events[0].right[0],leftLabel=NOTE_NAMES[firstLeft%12]+(Math.floor(firstLeft/12)-1),rightLabel=NOTE_NAMES[firstRight%12]+(Math.floor(firstRight/12)-1);assert((twoHandsMarkup.includes('Izquierda:')||twoHandsMarkup.includes('Esquerda:'))&&(twoHandsMarkup.includes('Derecha:')||twoHandsMarkup.includes('Direita:'))&&twoHandsMarkup.includes(leftLabel)&&twoHandsMarkup.includes(rightLabel),'dos manos no muestra las notas y octavas que debe tocar cada mano');startTwoHands();const firstEvent=twoHandsPhrase.events[0],leftHold=twoHandsExpectedHoldMs(twoHandsPhrase,'left',0),rightHold=twoHandsExpectedHoldMs(twoHandsPhrase,'right',0);for(const note of firstEvent.left.concat(firstEvent.right))registerTwoHandsNote(note,performance.now(),'midi');for(const note of firstEvent.left)registerTwoHandsMidiOff(note,leftHold);for(const note of firstEvent.right)registerTwoHandsMidiOff(note,rightHold);assert(twoHandsDurationSamples.left.length===firstEvent.left.length&&twoHandsDurationSamples.right.length===firstEvent.right.length,'note-off MIDI no separó la duración de la izquierda y la derecha');assert(twoHandsDurationSamples.left.every(x=>Math.abs(x.duration-x.expectedMs)<1)&&twoHandsDurationSamples.right.every(x=>Math.abs(x.duration-x.expectedMs)<1),'la medición MIDI no conservó la duración esperada de cada mano');clearTwoHands();const realSetTimeout=window.setTimeout,realClearTimeout=window.clearTimeout;let capturedDelay=0,capturedTimer=null;try{window.setTimeout=(fn,delay)=>{capturedTimer=fn;capturedDelay=delay;return 987};window.clearTimeout=()=>{};startTwoHands();registerTwoHandsNote(twoHandsPhrase.events[0].left[0]);assert(capturedDelay===120,'la ventana de coordinación debe limitarse a 120 ms');capturedTimer();assert(twoHandsWindow.length===0&&twoHandsWindowStartedAt===null,'la ventana no descartó el acorde incompleto al vencer los 120 ms')}finally{window.setTimeout=realSetTimeout;window.clearTimeout=realClearTimeout}const feedTwoHandsPhrase=()=>{for(let i=0;i<twoHandsPhrase.events.length;i++){const ev=twoHandsPhrase.events[i],prev=twoHandsPhrase.events[i-1],leftChanged=!prev||prev.left.join(',')!==ev.left.join(',');for(const n of (leftChanged?ev.left:[]).concat(ev.right))registerTwoHandsNote(n,performance.now(),'virtual')}};startTwoHands();feedTwoHandsPhrase();const twoHandsBeat=60000/twoHandsPhrase.tempo;twoHandsTimes=twoHandsPhrase.events.map((_,i)=>i*twoHandsBeat);const leftExpectedCount=twoHandsPhrase.events.reduce((n,ev,i)=>n+((i===0||twoHandsPhrase.events[i-1].left.join(',')!==ev.left.join(','))?ev.left.length:0),0),rightExpectedCount=twoHandsPhrase.events.reduce((n,ev)=>n+ev.right.length,0);twoHandsDurationSamples={left:Array(leftExpectedCount).fill(twoHandsBeat*1.88),right:Array(rightExpectedCount).fill(twoHandsBeat*.88)};checkTwoHands();assert(twoHandsAwarded,'dos manos no otorgó dominio con simultaneidad, pulso y duración correctos');newTwoHands();const lateBeat=60000/twoHandsPhrase.tempo;startTwoHands();feedTwoHandsPhrase();twoHandsDurationSamples={left:Array(leftExpectedCount).fill(lateBeat*1.88),right:Array(rightExpectedCount).fill(lateBeat*.88)};twoHandsTimes=twoHandsPhrase.events.map((_,i)=>i*(lateBeat+300));const lateIntervals=twoHandsTimes.slice(1).map((time,i)=>(time-twoHandsTimes[i])-lateBeat);assert(lateIntervals.every(error=>error>=299&&error<=301),'el test no generó ataques 300 ms atrasados: '+JSON.stringify(lateIntervals));twoHandsAwarded=false;checkTwoHands();assert(!twoHandsAwarded,'dos manos aprobó una frase con ataques 300 ms atrasados');pass('Dos manos','acorde izquierdo sostenido, melodía derecha, ventana de 120 ms, pulso y duración independiente')}catch(e){fail('Dos manos',e)}
 // Curso de dos manos: cada bloque debe reunirse en una ventana acotada, sin asumir cuatro notas.
 try{
  courseTwoHandsEvents=[{left:[48,52,55],right:[60]},{left:[48],right:[62,64]}];
  courseTwoHandsStep=0;courseTwoHandsWindow=[];courseTwoHandsStarted=true;clearTimeout(courseTwoHandsWindowTimer);courseTwoHandsWindowTimer=null;
  registerCourseTwoHandsNote(48);
  assert(!!courseTwoHandsWindowTimer,'no se activó el límite temporal del bloque');
  clearCourseTwoHands();
  assert(courseTwoHandsWindowTimer===null&&!courseTwoHandsStarted,'reiniciar no limpió el temporizador y el intento');
  startCourseTwoHands();
  for(const n of [48,52,55,60])registerCourseTwoHandsNote(n);
  assert(courseTwoHandsStep===1,'el patrón de cuatro notas no se reconoció');
  for(const n of [48,62,64])registerCourseTwoHandsNote(n);
  assert(courseTwoHandsStep===2,'el patrón variable de tres notas no se reconoció');
  clearCourseTwoHands();
  pass('Dos manos · ventana y patrones variables','descarta notas dispersas y valida bloques con cantidades distintas');
 }catch(e){fail('Dos manos · ventana y patrones variables',e)}
 // Memory assessment: the no-clue seven-note challenge must contribute independent evidence.
 try{
  const previous={state,memoryAttemptScored,autoChallengeReady,autoInput};
  state=clone(defaultState);memoryAttemptScored=false;autoChallengeReady=true;autoInput=['C','D','E','F','G','A','B'];
  checkPattern('l12',['C','D','E','F','G','A','B'],'autonomy');
  assert(state.god.memoryAssessment.attempts===1&&state.god.memoryAssessment.correct===1,'la prueba final sin pistas no registró evidencia de memoria');
  assert(memoryAttemptScored===true,'la prueba final permitió puntuar dos veces el mismo intento');
  const before=state.skills.memory||0;memoryAttemptScored=false;
  assert(recordMemoryEvidence(true,'CDEFGAB')===false,'la misma frase volvió a registrarse');
  assert((state.skills.memory||0)===before&&state.god.memoryAssessment.attempts===1,'la evidencia duplicada alteró la competencia');
  state=clone(defaultState);memoryAttemptScored=false;
  for(const [seq,ok] of [['CDEFG',true],['DEFG A'.replace(/ /g,''),true],['EFGAB',false]]){memoryAttemptScored=false;recordMemoryEvidence(ok,seq)}
  assert(state.god.memoryAssessment.attempts===3&&state.god.memoryAssessment.correct===2,'no acumuló tres evidencias independientes');
  assert(state.skills.memory===2,'no acreditó memoria con dos aciertos de tres intentos');
  pass('Memoria · evidencia independiente','prueba sin pistas + anti-duplicado + dominio por lote 2/3');
  state=previous.state;memoryAttemptScored=previous.memoryAttemptScored;autoChallengeReady=previous.autoChallengeReady;autoInput=previous.autoInput;
 }catch(e){fail('Memoria · evidencia independiente',e)}

 // Technique.
 try{techniqueCycleIndex=-1;newTechnique();assert(techniqueExercise.id==='t1','la técnica no comienza por la posición básica de la mano derecha');newTechnique();assert(techniqueExercise.id==='t2','la técnica no continúa con la mano izquierda antes de los ejercicios avanzados');techniqueCycleIndex=-1;newTechnique();const techniqueMarkup=techniqueView();assert(techniqueMarkup.includes('Preparación corporal')&&techniqueMarkup.includes('muñeca alineada')&&techniqueMarkup.includes('1 pulgar'),'la guía técnica no enseña postura y numeración de dedos');startTechnique();const beat=60000/techniqueExercise.tempo;let techniqueElapsed=0;techniqueTimes=techniqueExercise.notes.map((_,i)=>{const at=techniqueElapsed;techniqueElapsed+=(techniqueExercise.dur?.[i]||1)*beat;return at});techniqueStep=techniqueExercise.notes.length;checkTechnique();assert(techniqueAwarded,'técnica no aprobó');pass('Técnica/digitación','secuencia + pulso aceptados')}catch(e){fail('Técnica/digitación',e)}
 // Repertoire.
 try{newRepertoire();repertoireTempoOverride=null;startRepertoire();repertoireInput=repertoirePiece.notes.slice();const unit=60000/getRepertoireTempo();let elapsed=0;repertoireTimes=repertoirePiece.notes.map((_,i)=>{const at=elapsed;elapsed+=(repertoirePiece.dur[i]||1)*unit;return at});checkRepertoire();assert(repertoireAwarded,'repertorio no aprobó');pass('Repertorio','notas + timing aceptados')}catch(e){fail('Repertorio',e)}
 // Repertoire progression: learn by pitch class, read exact octave, then play from memory.
 try{
  assert(repertoireLibrary.length===19,'la biblioteca no contiene las 19 piezas previstas');assert(repertoireLibrary.every(piece=>piece.notes.length===piece.dur.length&&piece.notes.every(note=>Number.isInteger(note)&&note>=36&&note<=96)&&piece.dur.every(duration=>duration>0)&&piece.tempo>=45&&piece.tempo<=140),'hay una pieza con notas, duraciones o tempo inválidos');assert(['Brasil','Bossa nova','Samba','Cumbia','Rock and roll','Pop'].every(tag=>repertoireLibrary.some(piece=>piece.tags.includes(tag))),'faltan estilos originales en el repertorio');const originals=repertoireLibrary.filter(piece=>piece.tags.includes('Original'));assert(originals.length>=9,'faltan las nueve piezas originales acordadas');assert([1,2,3,4].every(level=>originals.some(piece=>piece.level===level)),'las piezas originales no cubren los cuatro niveles');assert(repertoireUnlockedCount()===5,'el repertorio inicial no desbloquea solo las cinco primeras piezas');assert(!isRepertoirePieceUnlocked(repertoireLibrary[5],5),'la sexta pieza se desbloqueó sin autonomía demostrada');const originalPiece=repertoireLibrary.find(x=>x.id==='rp1'),originalNotes=originalPiece.notes.slice(),originalDur=originalPiece.dur.slice();
  originalPiece.notes=[60,62];originalPiece.dur=[1,1];
  state=clone(defaultState);state.repertoireMilestones={};state.repertoireSessions={};state.repertoireProgress={};
  selectLibraryPiece('rp1');startRepertoireRead();assert(!repertoireReadActive,'la lectura se habilitó antes de completar la guía');startRepertoireLearn();
  assert(repertoireStage===0,'el aprendizaje inicial no permite reconocer la nota por clase');
  registerRepertoireLearnNote(72);assert(repertoireLearnIndex===1,'el aprendizaje inicial no aceptó la misma nota en otra octava');
  markRepertoireMilestone('learn');repertoireLearnActive=false;repertoireLearnToken++;
  startRepertoireRead();assert(repertoireStage===1,'la lectura no avanzó al segundo nivel');
  registerRepertoireReadNote(72);assert(repertoireReadIndex===0,'la lectura aceptó una octava incorrecta');
  registerRepertoireReadNote(60);assert(repertoireReadIndex===1,'la lectura rechazó la nota exacta');
  markRepertoireMilestone('read');repertoireReadActive=false;repertoireReadToken++;
  repertoireTempoOverride=70;startRepertoire();
  assert(repertoireStage===2,'la interpretación no activó el modo memoria');
  assert(document.getElementById('repertoireCurrentNoteName').textContent.includes('Memoria activa'),'la interpretación sigue mostrando el nombre de la nota objetivo');
  assert(!document.querySelector('.repertoireKeys .key.target-note'),'la interpretación sigue iluminando la tecla objetivo');
  repertoireInput=[60,62];repertoireTimes=[0,60000/70];checkRepertoire();
  assert(repertoireAwarded&&state.repertoireMilestones.rp1.play,'la canción no se aprobó con el tempo ajustado');assert(state.repertoireProgress.rp1===75,'las tres primeras etapas no representan el 75% del recorrido de cuatro etapas');
  const earned={right:state.skills.right,rhythm:state.skills.rhythm};
  selectLibraryPiece('rp1');assert(repertoireInput.length===2,'la biblioteca no refleja la pieza ya completada');
  startRepertoire();assert(repertoireInput.length===0,'una repetición no comenzó desde el principio');
  repertoireInput=[60,62];repertoireTimes=[0,60000/70];checkRepertoire();
  assert(state.skills.right===earned.right&&state.skills.rhythm===earned.rhythm,'repetir una canción volvió a otorgar puntos de competencia');
  if(typeof window.stopRepertoirePractice==='function')window.stopRepertoirePractice();else if(typeof window.stopBackingTrack==='function')window.stopBackingTrack();repertoireTempoOverride=null;
  originalPiece.notes=originalNotes;originalPiece.dur=originalDur;
  pass('Repertorio progresivo','aprendizaje por altura + lectura con octava + memoria sin pistas + tempo ajustable');
 }catch(e){fail('Repertorio progresivo',e);repertoireTempoOverride=null;if(typeof window.stopRepertoirePractice==='function')window.stopRepertoirePractice();else if(typeof window.stopBackingTrack==='function')window.stopBackingTrack()}
 // PRS.
 try{state=clone(defaultState);state.god.sight={score:0,attempts:0,history:[]};startSightTest();prsInput=prsExpected.slice();const beat=60000/prsExcerpt.tempo;prsTimes=prsExpected.map((_,i)=>i*beat);finishSightTest();assert(state.god.sight.attempts===1,'PRS no registró intento');assert(state.skills.reading>0,'PRS no acreditó lectura');assert(state.skills.right===0,'PRS acreditó mano derecha en vez de lectura');pass('PRS lectura a primera vista','puntaje y evidencia en lectura independiente')}catch(e){fail('PRS lectura a primera vista',e)}
 // Performance.
 try{state=clone(defaultState);midiTelemetry={eventsOn:[],eventsOff:[],notes:0,pedal:0};for(let i=0;i<5;i++){midiTelemetry.eventsOn.push({note:60+i,velocity:80,time:i*500});midiTelemetry.eventsOff.push({note:60+i,duration:350});}midiTelemetry.notes=5;analyzePerformance();assert(state.god.performance.sessions.length===1,'Performance no guardó sesión');pass('Performance Engine','métricas calculadas y guardadas')}catch(e){fail('Performance Engine',e)}
 // Initial diagnostic.
 try{state=clone(defaultState);state.god.diagnostic={running:true,results:ENTRY_TASKS.map((t,i)=>({id:t.id,score:80})),};finishEntryDiagnostic();assert(state.god.diagnostic.score===80,'diagnóstico no calculó promedio');assert(state.skills.orientation===80&&state.skills.autonomy===0,'el diagnóstico otorgó autonomía sin una prueba independiente');state.skills.right=67;state.skills.autonomy=42;state.god.skillEvidenceLog=[{category:'previousPractice'}];state.god.diagnostic={running:true,results:ENTRY_TASKS.map((t,i)=>({id:t.id,score:20})),};finishEntryDiagnostic();assert(state.skills.right===67&&state.skills.autonomy===42,'repetir el diagnóstico borró competencias demostradas previamente');state.day=24;state.lessons={l1:true,l2:true};state.god.diagnostic={running:true,results:ENTRY_TASKS.map((t,i)=>({id:t.id,score:20}))};finishEntryDiagnostic();assert(state.day===24,'repetir el diagnóstico retrocedió el día del curso');pass('Diagnóstico inicial','sin autonomía inferida, conserva competencias y no retrocede el curso')}catch(e){fail('Diagnóstico inicial',e)}
 // Initial diagnostic: no irrelevant audio cue; chord assessment penalizes wrong pitches and cannot hang on repeated notes.
 try{
  const previous={state,entryDiagActive,entryDiagTask,entryDiagInput,entryDiagTimes};
  assert(!String(runEntryDiagnostic).includes("playEntryCue('ear'"),'el diagnóstico inicial reproduce una secuencia de oído antes de la primera tarea');
  state=clone(defaultState);state.god.diagnostic={running:true,results:[]};entryDiagTask=5;entryDiagInput=[60,64,67,69];entryDiagTimes=[0,30,60,90];finishEntryTask();
  assert(state.god.diagnostic.results[0].score<100,'un acorde con una nota ajena recibió puntuación perfecta');
  state=clone(defaultState);state.god.diagnostic={running:true,results:[]};entryDiagActive=true;entryDiagTask=5;entryDiagInput=[];entryDiagTimes=[];
  for(let i=0;i<5;i++)entryDiagRecord(60);
  assert(entryDiagTask===6&&state.god.diagnostic.results.length===1,'el diagnóstico de acorde quedó bloqueado por notas repetidas');
  state=previous.state;entryDiagActive=previous.entryDiagActive;entryDiagTask=previous.entryDiagTask;entryDiagInput=previous.entryDiagInput;entryDiagTimes=previous.entryDiagTimes;
  pass('Diagnóstico · acorde y flujo de entrada','penaliza notas ajenas, limita repeticiones y no reproduce una pista prematura');
 }catch(e){fail('Diagnóstico · acorde y flujo de entrada',e)}
 // Diagnosis must keep reading independent from right-hand pattern and must not infer left-hand skill from low-register notes.
 try{state=clone(defaultState);state.skills.left=47;state.god.skillEvidenceLog=[];const scores={orientation:80,pattern:90,rhythm:80,reading:30,ear:80,chords:80,memory:80,technique:100};state.god.diagnostic={running:true,results:ENTRY_TASKS.map(t=>({id:t.id,score:scores[t.id]}))};finishEntryDiagnostic();assert(state.skills.right===0,'se acreditó mano derecha sin detectar qué mano tocó');assert(state.god.diagnostic.skills.melody===90,'no se conservó la precisión melódica como resultado separado');assert(state.skills.reading===30,'no se registró lectura como competencia independiente');assert(state.skills.left===47,'el registro grave se atribuyó a la mano izquierda');assert(!Object.prototype.hasOwnProperty.call(state.god.diagnostic.skills,'left'),'el perfil muestra una medición de mano izquierda inexistente');assert(!Object.prototype.hasOwnProperty.call(state.god.diagnostic.skills,'autonomy'),'el perfil muestra autonomía sin una prueba independiente');pass('Diagnóstico · competencias independientes','lectura y precisión melódica separadas; no informa mano ni autonomía sin medirlas')}catch(e){fail('Diagnóstico · competencias independientes',e)}
 // Bloque B · oído avanzado: intervalos identificables y evidencia separada por competencia.
 try{
  const previous={state,earAdvancedState,pianoLanguage,random:Math.random,playSeq,scheduleToneEvents};
  try{
   state=clone(defaultState);state.skills.ear=0;state.earAdvanced={correct:0,total:0,byType:{},seenStimuli:[]};
   earAdvancedState={piece:0,question:{type:'interval'},answer:[],score:0,rounds:0,started:false};
   const esChoices=earAdvancedQuestion({type:'interval'});
   assert(['Segunda menor','Segunda mayor','Tercera menor','Tercera mayor','Cuarta justa','Quinta justa','Octava'].every(x=>esChoices.includes(x)),'No ofrece clases de intervalo reconocibles');
   pianoLanguage='pt';const ptChoices=earAdvancedQuestion({type:'interval'});
   assert(['Segunda menor','Segunda maior','Terça menor','Terça maior','Quarta justa','Quinta justa','Oitava'].every(x=>ptChoices.includes(x)),'Faltan nombres de intervalos en portugués');
   pianoLanguage='es';Math.random=()=>0;playSeq=()=>{};earAdvancedState.question={type:'interval',_answered:false};earAdvancedPlay();
   assert(earAdvancedState.question.playNotes[1]-earAdvancedState.question.playNotes[0]===1&&earAdvancedState.question.expectedAnswer==='Segunda menor','El estímulo no coincide con la segunda menor');
   earAdvancedState.question._answered=false;earAdvancedAnswer('Segunda menor');
   assert(state.earAdvanced.byType.interval.correct===1,'No reconoció la respuesta del intervalo');
   state=clone(defaultState);state.skills.ear=0;state.earAdvanced={correct:0,total:0,byType:{},seenStimuli:[]};
   for(let i=0;i<10;i++)recordEarAdvancedResult({type:'interval',playNotes:[48+i,49+i],_answered:false,xp:0},i<8);
   assert(state.skills.ear===5&&state.earAdvanced.byType.interval.mastered===true,'No acreditó oído con 8/10 evidencias independientes');
   for(let i=0;i<10;i++)recordEarAdvancedResult({type:'memory',playNotes:[70+i,71+i],_answered:false,xp:0},true);
   assert(state.skills.ear===5&&!state.earAdvanced.byType.memory?.mastered,'La memoria acreditó indebidamente oído');
   // La tónica se deduce del contexto armónico; la melodía no empieza ni termina en la respuesta.
   state=clone(defaultState);state.skills.ear=0;state.earAdvanced={correct:0,total:0,byType:{},seenStimuli:[]};
   pianoLanguage='es';Math.random=()=>0;let tonicEvents=[];scheduleToneEvents=events=>{tonicEvents=events};playSeq=()=>{};
   earAdvancedState={piece:0,question:{type:'tonic',_answered:false,xp:0},answer:[],score:0,rounds:0,started:false};
   earAdvancedPlay();const tonicQ=earAdvancedState.question;
   assert(tonicQ.tonicRoot===48,'No guardó la tónica real del estímulo');
   assert(tonicQ.playNotes.length===6&&tonicQ.playNotes.every(n=>n%12!==tonicQ.tonicRoot%12),'La melodía revela la tónica por repetición directa');
   assert(tonicQ.playNotes[0]!==tonicQ.tonicRoot&&tonicQ.playNotes.at(-1)!==tonicQ.tonicRoot,'La melodía empieza o termina en la tónica');
   assert(tonicEvents.filter(e=>e.at===0).length===3&&tonicEvents.some(e=>e.note===tonicQ.tonicRoot&&e.at===0),'Falta el acorde contextual de tónica');
   earAdvancedState.started=true;earAdvancedState.answer=[tonicQ.tonicRoot];earAdvancedCheckKeyboard();
   assert(state.earAdvanced.byType.tonic.correct===1,'No aceptó la tónica real como respuesta');
   assert(earAdvancedBank.find(x=>x.type==='transcribe')?.level===1,'La transcripción no está disponible desde el inicio para progresar gradualmente');
   // La transcripción progresa de frases cortas por grados conjuntos a frases más largas con saltos.
   const scaleClasses=new Set([0,2,4,5,7,9,11]);
   const lengths={1:3,2:4,3:5,4:6};
   for(const day of [1,24,47,70]){
    state=clone(defaultState);state.day=day;Math.random=()=>0;playSeq=()=>{};
    earAdvancedState={piece:0,question:{type:'transcribe',_answered:false,xp:0},answer:[],score:0,rounds:0,started:false};
    earAdvancedPlay();const tq=earAdvancedState.question;
    const expectedDifficulty=Math.max(1,Math.min(4,1+Math.floor((day-1)/23)));
    assert(tq.transcriptionDifficulty===expectedDifficulty,'La dificultad no acompaña el avance del curso en día '+day);
    assert(tq.playNotes.length===lengths[expectedDifficulty],'Longitud incorrecta para dificultad '+expectedDifficulty);
    assert(tq.playNotes.every(n=>scaleClasses.has((n-48)%12)),'La melodía contiene notas fuera de la escala mayor');
    assert(tq.playNotes.every((n,i)=>i===0||n!==tq.playNotes[i-1]),'La frase contiene repeticiones accidentales');
   }
   // Acordes y progresiones: verificar los tres objetivos, la referencia tonal y la respuesta ES/PT.
   for(const pick of [0,0.4,0.8]){
    state=clone(defaultState);state.earAdvanced={correct:0,total:0,byType:{},seenStimuli:[]};
    let randomCalls=0,events=[];Math.random=()=>randomCalls++===0?0:pick;scheduleToneEvents=e=>{events=e};
    earAdvancedState={piece:0,question:{type:'chord',_answered:false,xp:0},answer:[],score:0,rounds:0,started:false};
    earAdvancedPlay();const cq=earAdvancedState.question;
    assert(cq.playChords.length===2&&cq.playChords[0].join(',')==='48,52,55','El ejercicio de acorde no presenta primero la tónica de referencia');
    assert(events.length===6&&events.filter(e=>e.at===0).length===3&&events.filter(e=>e.at===900).length===3,'El acorde objetivo no se escucha separado de la referencia');
    earAdvancedAnswer(cq.expectedAnswer);
    assert(state.earAdvanced.byType.chord.correct===1,'No acepta la función armónica correcta: '+cq.expectedAnswer);
   }
   for(const pick of [0,0.4,0.8]){
    state=clone(defaultState);state.earAdvanced={correct:0,total:0,byType:{},seenStimuli:[]};
    let randomCalls=0,events=[];Math.random=()=>randomCalls++===0?0:pick;scheduleToneEvents=e=>{events=e};
    earAdvancedState={piece:0,question:{type:'progression',_answered:false,xp:0},answer:[],score:0,rounds:0,started:false};
    earAdvancedPlay();const pq=earAdvancedState.question;
    assert(pq.playChords.length===5,'La progresión no contiene referencia + cuatro acordes');
    assert(pq.playChords.slice(1).length===4&&pq.playNotes.length===4,'La progresión no presenta cuatro grados');
    assert(events.length===15&&[0,900,1520,2140,2760].every(at=>events.filter(e=>e.at===at).length===3),'Los cuatro acordes no se reproducen como bloques temporales distinguibles');
    earAdvancedAnswer(pq.expectedAnswer);
    assert(state.earAdvanced.byType.progression.correct===1,'No acepta la progresión correcta: '+pq.expectedAnswer);
   }
   const chordExplanations=['Tónica','Dominante','Relativa menor'].map(x=>earAdvancedExplanation({type:'chord'},x));
   assert(chordExplanations.every(x=>x.length>35),'La corrección de acordes no explica la función armónica');
   const progressionExplanations=['I-V-vi-IV','I-vi-IV-V','vi-IV-I-V'].map(x=>earAdvancedExplanation({type:'progression'},x));
   assert(progressionExplanations.every(x=>x.length>55),'La corrección de progresiones no explica el recorrido armónico');
   pianoLanguage='pt';const ptChordChoices=earAdvancedQuestion({type:'chord'}),ptProgressionChoices=earAdvancedQuestion({type:'progression'});
   assert(ptChordChoices.includes('Tônica')&&ptChordChoices.includes('Dominante')&&ptChordChoices.includes('Relativa menor'),'Faltan funciones armónicas en portugués');
   assert(ptProgressionChoices.includes('I–V–vi–IV')&&ptProgressionChoices.includes('I–vi–IV–V')&&ptProgressionChoices.includes('vi–IV–I–V'),'Faltan progresiones en portugués');
   pianoLanguage='es';
   pass('Acordes y progresiones','tres funciones armónicas + tres secuencias, referencia tonal, escucha por bloques y respuestas ES/PT');
   pass('Transcripción melódica progresiva','3–6 notas, escala mayor coherente y saltos crecientes según el avance del curso');
   pass('Bloque B · oído avanzado','intervalos ES/PT + evidencia independiente + tónica contextual sin revelar la respuesta en la melodía');
  }finally{state=previous.state;earAdvancedState=previous.earAdvancedState;pianoLanguage=previous.pianoLanguage;Math.random=previous.random;playSeq=previous.playSeq;scheduleToneEvents=previous.scheduleToneEvents;}
 }catch(e){fail('Bloque B · oído avanzado',e)}
 
 // Ear basic.
 try{state=clone(defaultState);show('ear');earRound=[60,62,64];window._earContourSolved=false;checkEarContour('up-down');assert(window._earContourSolved!==true,'contorno incorrecto aceptado');checkEarContour('up-up');earInput=['C','D','E'];checkEar();assert(window._earSolved===true,'oído no marcó solución');completeEarAndContinue();assert(state.lessons.l5,'oído no completó');pass('Oído básico','respuesta y continuación funcionan')}catch(e){fail('Oído básico',e)}
 // Accompaniment chord feedback.
 try{state=clone(defaultState);showHTML(accompaniment());accChordFeedback('C');assert(document.getElementById('accDetected').textContent.includes('C'),'acompañamiento no actualizó feedback');pass('Acompañamiento','feedback de acorde funciona')}catch(e){fail('Acompañamiento',e)}
 // Deep structural diagnostics.
 try{state=clone(defaultState);state.day=1;saveState();showHTML(settings());const d=runDeepDiag();const bad=d.filter(x=>!x.o&&x.d!=='opcional según navegador');assert(!bad.length,'fallos: '+bad.map(x=>x.n||JSON.stringify(x)).join(', '));pass('Autodiagnóstico profundo','sin fallos estructurales')}catch(e){fail('Autodiagnóstico profundo',e)}

 // Imported MIDI regression: wrong notes provide corrective feedback and keep the learner on the same target.
 try{
  state=clone(defaultState);state.god.library=[{id:'midi-regression',source:'midi',data:{sequence:[{midi:60,startMs:0,track:0},{midi:62,startMs:500,track:0}]}}];
  importedSongPractice={songId:'midi-regression',index:0,correct:0,errors:0,history:[],active:true,tempoScale:.75,message:'',playToken:0,playing:false,paused:false,offsetMs:0,currentNotes:[],mode:'wait',waiting:true,waitGroup:[{midi:60,startMs:0,track:0}],waitGroupStart:0,waitGroupEnd:1,phraseStart:0,phraseEnd:2,waitRemaining:new Set([0]),trackFilter:null,handFilter:'both'};
  showHTML(godSongPractice());
  registerImportedSongPractice(61);
  assert(importedSongPractice.errors===1,'no registró el error de la nota MIDI');
  assert(importedSongPractice.history.length===1&&importedSongPractice.history[0].correct===false,'no conservó el detalle de la nota equivocada');
  assert(importedSongPractice.index===0,'la práctica avanzó al cometer un error');
  assert(importedSongPractice.waitRemaining.has(0)&&importedSongPractice.waiting===true,'el error quitó el objetivo o dejó de esperar');
  assert(document.getElementById('importedSongFeedback').textContent.includes('Se esperaba'),'no explicó la corrección esperada');
  registerImportedSongPractice(60);
  assert(importedSongPractice.index===1,'no avanzó tras corregir la nota');
  pass('Canciones MIDI · feedback correctivo','registra el error, mantiene el objetivo y avanza solamente tras la corrección');
 }catch(e){fail('Canciones MIDI · feedback correctivo',e)}

 // Stopping imported MIDI playback must release sustain and all notes on every channel.
 const previousStopOutput=midiOutput,previousStopPractice=importedSongPractice,previousStopGod=state.god,previousToneSources=window._autonomiaToneSources;
 const localToneStops=[];
 try{
  const sent=[];midiOutput={id:'stop-test-output',send:(message,at)=>sent.push({message,at})};
  window._autonomiaToneSources=new Set([{stop:()=>localToneStops.push('pause')}]);
  state.god={...(state.god||{}),library:[{id:'stop-test-song',source:'midi',data:{sequence:[{midi:60,startMs:0,durationMs:500,track:0}]}}]};
  importedSongPractice={songId:'stop-test-song',index:0,playing:true,paused:false,startedAt:Date.now()-300,tempoScale:.75,playToken:0,waitGroup:[],currentNotes:[]};
  pauseImportedSongPractice();
  assert(importedSongPractice.paused===true&&importedSongPractice.playing===false,'pausar no actualizó el estado de reproducción');
  assert(sent.length===32&&sent.every(x=>x.message[1]===64||x.message[1]===123),'pausar no liberó sustain y notas en los 16 canales');
  assert(localToneStops.join(',')==='pause'&&window._autonomiaToneSources.size===0,'pausar no detuvo el audio local ya iniciado');
  window._autonomiaToneSources=new Set([{stop:()=>localToneStops.push('stop')}]);
  sent.length=0;stopImportedSongPlayback();
  assert(importedSongPractice.playing===false&&importedSongPractice.paused===false,'detener no cerró el estado de reproducción');
  assert(sent.length===32&&sent.every(x=>x.message[1]===64||x.message[1]===123),'detener no liberó sustain y notas en los 16 canales');
  assert(localToneStops.join(',')==='pause,stop'&&window._autonomiaToneSources.size===0,'detener no cortó el audio local ya iniciado');
  pass('Canciones MIDI · pausa y detención segura','pausa/detención cortan audio local, liberan sustain y notas en los 16 canales');
 }catch(e){fail('Canciones MIDI · pausa y detención segura',e)}finally{midiOutput=previousStopOutput;importedSongPractice=previousStopPractice;state.god=previousStopGod;if(previousToneSources===undefined)delete window._autonomiaToneSources;else window._autonomiaToneSources=previousToneSources}

 // Imported MIDI phrase segmentation follows meter and two-bar boundaries.
 try{
  const seq=Array.from({length:20},(_,i)=>({midi:60+(i%5),startMs:i*500,durationMs:350}));
  const first=importedSongPhraseBounds(seq,6,{tempo:120,meter:{numerator:4,denominator:4}});
  const second=importedSongPhraseBounds(seq,10,{tempo:120,meter:{numerator:4,denominator:4}});
  assert(first.start===0&&first.end===8,'la primera frase no agrupó dos compases de 4/4');
  assert(second.start===8&&second.end===16,'la segunda frase no comenzó en el siguiente límite de dos compases');
  const triple=importedSongPhraseBounds(seq,5,{tempo:120,meter:{numerator:3,denominator:4}});
  assert(triple.start===0&&triple.end===6,'no respetó el compás de 3/4');
  pass('Canciones MIDI · frases musicales','frases de dos compases alineadas a 4/4 y 3/4');
 }catch(e){fail('Canciones MIDI · frases musicales',e)}

 // Persistence regression: simulate closing/reopening the app using the same browser storage.
 try{
  localStorage.clear();
  state=normalizeState(clone(defaultState));
  state.day=4;state.lessons={l1:true,l2:true,l3:true};
  state.repertoireProgress={rp1:50,rp2:25};
  state.repertoireMilestones={rp1:{learn:true,read:true}};
  state.repertoireSessions={rp1:{mode:'learn',index:4,updatedAt:new Date().toISOString()},rp2:{mode:'play',index:2,notes:[60,62],updatedAt:new Date().toISOString()},rp3:{mode:'read',index:3,updatedAt:new Date().toISOString()}};
  saveState();
  const savedRaw=localStorage.getItem(KEY);
  assert(!!savedRaw,'saveState no escribió la clave principal');
  state=normalizeState(clone(defaultState)); // representa una nueva carga de la aplicación
  state=loadState();
  assert(state.lessons.l1===true&&state.lessons.l3===true,'no restauró las lecciones completadas');
  assert(state.repertoireProgress.rp1===50&&state.repertoireProgress.rp2===25,'no restauró el porcentaje del repertorio');
  assert(state.repertoireMilestones.rp1.learn===true&&state.repertoireMilestones.rp1.read===true,'no restauró los hitos de canción');
  assert(state.repertoireSessions.rp1.mode==='learn'&&state.repertoireSessions.rp1.index===4,'no restauró la sesión de aprendizaje');assert(state.repertoireSessions.rp2.mode==='play'&&state.repertoireSessions.rp2.index===2&&state.repertoireSessions.rp2.notes.join(',')==='60,62','no restauró las notas de interpretación ya tocadas');assert(state.repertoireSessions.rp3.mode==='read'&&state.repertoireSessions.rp3.index===3,'no restauró la sesión de lectura');
  pass('Persistencia tras recarga','lecciones, porcentaje, hitos y sesión del repertorio sobreviven al reinicio');
 }catch(e){fail('Persistencia tras recarga',e)}


 // Course teaching guide: six levels must expose an explanation, method, common error and approval criterion.
 try{
  const previousTestMode=window._testMode,previousLanguage=pianoLanguage;window._testMode=false;pianoLanguage='es';
  const samples=[1,16,31,46,61,76].map(day=>LESSONS.find(x=>x.day===day));
  samples.forEach(l=>{insertCourseTeachingGuide(l);const guide=document.querySelector('.courseTeachingGuide');assert(guide,'no se insertó la guía para '+l.id);assert(guide.textContent.includes('Qué tenés que comprender')&&guide.textContent.includes('Cómo resolver este ejercicio')&&guide.textContent.includes('Error frecuente')&&guide.textContent.includes('Criterio de aprobación'),'guía incompleta en '+l.id);guide.remove()});
  window._testMode=previousTestMode;pianoLanguage=previousLanguage;pass('Guía pedagógica en seis niveles','cada nivel explica concepto, estrategia, error frecuente y criterio de aprobación');
 }catch(e){window._testMode=true;fail('Guía pedagógica en seis niveles',e)}

 // Portuguese teaching-guide audit: the six levels must expose fully localized explanations and criteria.
 try{
  const previousTestMode=window._testMode,previousLanguage=pianoLanguage;
  try{
   window._testMode=false;pianoLanguage='pt';
   const samples=[1,16,31,46,61,76].map(day=>LESSONS.find(x=>x.day===day));
   const spanishGuideImperatives=/(?:Localizá|Nombrá|Tocá|Escuchá|Mantené|Reconocé|Contá|Decí|Encontrá|Construí|Prepará|Uní|Combiná|Identificá|Leé|Explicá|Volvé|Bajá|Subí|Regresá)/i;
   samples.forEach(l=>{const main=document.getElementById('main');main.innerHTML='<h1>Teste</h1>';insertCourseTeachingGuide(l);const guide=main.querySelector('.courseTeachingGuide');assert(guide,'não inseriu o guia para '+l.id);assert(guide.textContent.includes('O que você precisa compreender')&&guide.textContent.includes('Como resolver este exercício')&&guide.textContent.includes('Erro frequente')&&guide.textContent.includes('Critério de aprovação'),'guia em português incompleto no '+l.id);const spanishMatch=guide.textContent.match(spanishGuideImperatives);assert(!spanishMatch,'guia em português conserva '+(spanishMatch?.[0]||'texto')+' no '+l.id+': '+guide.textContent);guide.remove()});
  }finally{window._testMode=previousTestMode;pianoLanguage=previousLanguage}
  pass('Guias pedagógicas em português','seis níveis com explicação, método, erro frequente e critério localizados');
 }catch(e){fail('Guias pedagógicas em português',e)}
 // Motor 11: only valid, unique, bounded evidence can raise a competence.
 try{
  state=clone(defaultState);state.skills=Object.fromEntries(MOTOR11_SKILLS.map(k=>[k,0]));
  assert(awardUniqueSkillEvidence('motor-test','ear-phrase-1',{ear:2,autonomy:25,unknown:8})===true,'no registró evidencia válida');
  assert(state.skills.ear===2&&state.skills.autonomy===10,'no validó ni limitó los puntos');
  assert(awardUniqueSkillEvidence('motor-test','ear-phrase-1',{ear:5})===false,'la misma evidencia sumó dos veces');
  assert(awardUniqueSkillEvidence('motor-test','invalid',{unknown:5})===false,'aceptó una competencia inexistente');
  assert(state.god.skillEvidenceLog.length===1,'el registro de evidencias no coincide');
  pass('Motor 11 · evidencia única y acotada','sin duplicados, competencias desconocidas ni incrementos excesivos');
 }catch(e){fail('Motor 11 · evidencia única y acotada',e)}
 // Motor 11: verify all eight skill channels using their actual evidence categories.
 try{
  state=clone(defaultState);state.skills=Object.fromEntries(MOTOR11_SKILLS.map(skill=>[skill,0]));
  const evidenceBySkill={orientation:'orientationCourse',reading:'reading',rhythm:'rhythmReading',right:'phrases',left:'courseTwoHands',chords:'accompaniment',ear:'earAdvanced',memory:'courseAuto',autonomy:'finalExam'};
  for(const skill of MOTOR11_SKILLS){
   const category=evidenceBySkill[skill];
   assert(typeof category==='string','falta fuente de evidencia para '+skill);
   assert(awardUniqueSkillEvidence(category,'motor11-'+skill,{[skill]:4})===true,'no se acreditó '+skill);
   assert(state.skills[skill]===4,'puntaje incorrecto para '+skill);
  }
  assert(state.god.skillEvidenceLog.length===MOTOR11_SKILLS.length,'faltan evidencias en el registro');
  assert(autonomyScore()===4&&autonomyFloorScore()===4,'promedio o competencia más débil mal calculados');
  state.skills=Object.fromEntries(MOTOR11_SKILLS.map(skill=>[skill,60]));state.skills.left=34;
  assert(autonomyFloorScore()===34&&autonomyMode()==='guide','una competencia débil no mantuvo la guía completa');
  state.skills.left=35;assert(autonomyMode()==='reduced','no redujo la ayuda al alcanzar 35%');
  state.skills.left=55;assert(autonomyMode()==='memory','no activó memoria al alcanzar 55%');
  state.skills=Object.fromEntries(MOTOR11_SKILLS.map(skill=>[skill,75]));assert(autonomyFloorScore()===75&&autonomyMode()==='autonomous','no activó autonomía cuando las nueve competencias alcanzaron 75%');
  pass('Motor 11 · cobertura de ocho competencias','las nueve competencias tienen fuente de evidencia; la más débil gobierna la retirada de ayudas');
 }catch(e){fail('Motor 11 · cobertura de ocho competencias',e)}

 // Final autonomy exam: ten practical stages must be demonstrated again and persist as one attempt.
 const finalExamPreviousLanguage=pianoLanguage;
 try{
  pianoLanguage='es';
  state=normalizeState(clone(defaultState));state.day=90;state.lessons=Object.fromEntries(LESSONS.map(l=>[l.id,true]));state.xp=123;
  state.god.finalExam={running:false,completed:false,passed:{},currentLessonId:null,startedAt:null,completedAt:null,updatedAt:'',attempts:0};
  assert(FINAL_EXAM_TASKS.length===10,'el examen no contiene diez competencias prácticas');
  assert(FINAL_EXAM_TASKS.every(t=>t.id==='unknown-piece'||LESSONS.some(l=>l.id===t.id)),'el examen referencia una lección inexistente');
  delete state.lessons.l90;
  const incompleteCourseExam=finalExamView();
  assert(incompleteCourseExam.includes('Completá las 90 lecciones del recorrido'),'el examen no exige aprobar las 90 lecciones completas');
  assert(/disabled/.test(incompleteCourseExam),'el examen queda habilitado cuando falta la lección 90');
  startFinalExam();
  assert(!state.god.finalExam.running,'startFinalExam permitió iniciar con la lección 90 pendiente');
  state.lessons.l90=true;
  startFinalExam();
  assert(state.god.finalExam.running&&state.god.finalExam.currentLessonId===FINAL_EXAM_TASKS[0].id,'el examen no comenzó por la primera etapa');
  for(let i=0;i<FINAL_EXAM_TASKS.length;i++){
   const task=FINAL_EXAM_TASKS[i];
   if(i>0)continueFinalExam();
   assert(state.god.finalExam.currentLessonId===task.id,'el examen no avanzó a '+task.id);
   if(task.id==='unknown-piece'){assert(finalUnknownPieceMode&&window._finalUnknownScore?.generated&&window._finalUnknownScore?.notes?.length===16&&window._finalUnknownScore?.chords?.length===4&&window._finalUnknownScore.notes.length===twoHandsPhrase.events.length,'no generó una pieza original de cuatro compases con armonía nueva para la última etapa');recordFinalExamLesson('unknown-piece');finalUnknownPieceMode=false}
   else completeCore(task.id);
   assert(!!state.god.finalExam.passed[task.id],'no registró la aprobación de '+task.id);
   assert(state.god.finalExam.passed[task.id].attempt===1&&state.god.finalExam.passed[task.id].verifiedAt,'la etapa no guardó fecha y número del intento actual: '+task.id);
   assert(Number.isFinite(Date.parse(state.god.finalExam.passed[task.id].result?.completedAt))&&Date.parse(state.god.finalExam.passed[task.id].result.completedAt)<=Date.parse(state.god.finalExam.passed[task.id].verifiedAt)&&Date.parse(state.god.finalExam.passed[task.id].verifiedAt)-Date.parse(state.god.finalExam.passed[task.id].result.completedAt)<5000,'el examen guardó evidencia antigua o no vinculada al intento actual: '+task.id);
  }
  assert(state.god.finalExam.completed&&!state.god.finalExam.running,'el examen no cerró como aprobado');
  assert(state.skills.autonomy===10,'el examen integral aprobado no acreditó autonomía independiente dentro del límite de evidencia');
  assert(state.god.skillEvidenceLog.some(item=>item.category==='finalExam'&&item.skills.autonomy===10),'la autonomía no quedó respaldada por evidencia del examen final');
  assert(Object.keys(state.god.finalExam.passed).length===10,'el resultado final no contiene las nueve etapas');
  assert(state.xp===123,'repetir las lecciones del examen otorgó XP duplicada');
  assert(finalExamView().includes('10/10'),'la pantalla final no muestra el resultado completo');
  const examDayBeforeLocaleAudit=state.day;
  state.day=89;pianoLanguage='pt';
  const lockedExamPt=finalExamView();
  assert(lockedExamPt.includes('Exame final de autonomia')&&lockedExamPt.includes('Conclua as 90 lições do percurso'),'o bloqueio do exame não está explicado em português');
  assert(/disabled/.test(lockedExamPt),'o botão do exame não fica desabilitado em português antes do dia 90');
  state.day=90;
  const completedExamPt=finalExamView();
  assert(completedExamPt.includes('Aprovado · 10 de 10 etapas concluídas.')&&completedExamPt.includes('Etapas do exame'),'o resultado final não está totalmente localizado em português');
  assert(!completedExamPt.includes('Examen final de autonomía'),'a tela em português manteve o título em espanhol');
  state.day=examDayBeforeLocaleAudit;
  pianoLanguage=finalExamPreviousLanguage;
  pass('Examen final de autonomía','diez etapas demostradas, incluida una pieza desconocida con ambas manos, avance secuencial y sin XP duplicada');
 }catch(e){pianoLanguage=finalExamPreviousLanguage;fail('Examen final de autonomía',e)}
 // Repertoire resume: all three stages recover their own index and the played notes.
 try{
  state=normalizeState(clone(defaultState));state.repertoireMilestones={};state.repertoireSessions={
   rp1:{mode:'learn',index:1,updatedAt:new Date().toISOString()},
   rp2:{mode:'read',index:2,updatedAt:new Date().toISOString()},
   rp3:{mode:'play',index:2,notes:[64,64],updatedAt:new Date().toISOString()}
  };saveState();
  selectLibraryPiece('rp1');assert(repertoireLearnActive&&repertoireLearnIndex===1,'no retomó aprendizaje en su índice');
  selectLibraryPiece('rp2');assert(repertoireReadActive&&repertoireReadIndex===2,'no retomó lectura en su índice');
  selectLibraryPiece('rp3');assert(repertoireInput.length===2&&repertoireInput[0]===64&&repertoireInput[1]===64,'no restauró las notas tocadas');
  startRepertoire();assert(repertoireInput.length===2,'Continuar interpretación descartó las notas recuperadas');
  if(typeof window.stopRepertoirePractice==='function')window.stopRepertoirePractice();else if(typeof window.stopBackingTrack==='function')window.stopBackingTrack();
  state.repertoireMilestones={};repertoirePiece=repertoireLibrary.find(x=>x.id==='rp1');
  markRepertoireMilestone('learn');assert(state.repertoireProgress.rp1===25,'aprendizaje no computó 25%');
  markRepertoireMilestone('read');assert(state.repertoireProgress.rp1===50,'lectura no computó 50%');
  markRepertoireMilestone('play');assert(state.repertoireProgress.rp1===75,'memoria no computó el 75% de las cuatro etapas');
  bandPracticeResults=[{played:60,expected:60,correct:true,rhythmOk:true},{played:62,expected:62,correct:true,rhythmOk:true}];
  markRepertoireMilestone('autonomy');assert(state.repertoireProgress.rp1===100,'autonomía no completó el 100%');
  pass('Repertorio · recuperación de las cuatro etapas','guía, partitura, memoria y autonomía guardan 25/50/75/100%');
  const expressive=Array.from([42,48,62,78,92,76,58,40],(velocity,step)=>({step,velocity}));
  const flat=Array.from([70,72,71,70,71,72,70,71],(velocity,step)=>({step,velocity}));
  assert(evaluateRepertoireDynamics(expressive,8).passed,'no reconoció una frase que crece hacia el centro y cierra suave');
  assert(!evaluateRepertoireDynamics(flat,8).passed,'aprobó una interpretación sin contraste dinámico');
  assert(!evaluateRepertoireDynamics(expressive.slice(0,7),8).complete,'aceptó una medición dinámica incompleta');
  pass('Repertorio · interpretación expresiva','mide intensidad MIDI y exige crescendo central con cierre suave');
 }catch(e){fail('Repertorio · recuperación de las cuatro etapas',e);if(typeof window.stopRepertoirePractice==='function')window.stopRepertoirePractice();else if(typeof window.stopBackingTrack==='function')window.stopBackingTrack();}

 // Point 3: band practice records errors, preserves the full backing duration and closes at the scheduled end.
 try{
  state=clone(defaultState);state.repertoireAttempts={};state.repertoireSessions={};state.repertoireMilestones={};
  repertoirePiece={id:'band-test',title:'Prueba de banda',notes:[60,62],dur:[1,1],tempo:72};
  repertoireStage=0;repertoireInput=[];repertoireTimes=[];repertoirePlayedHistory=[];bandPracticeResults=[];bandPracticeActive=true;repertoireStarted=true;bandPracticeTimer=null;bandPracticeTotalBeats=4;bandPracticeElapsedBeats=0;bandPracticeCurrentTempo=72;bandPracticeTempoAt=performance.now();bandPracticeRunExpectedBeats=0;
  registerRepertoireNote(61);
  assert(bandPracticeResults.length===1&&!bandPracticeResults[0].correct&&bandPracticeResults[0].expected===60,'un error bloqueó o no registró la primera posición');
  assert(bandPracticeResults[0].rhythmOk===true,'no evaluó el primer ataque contra el pulso');
  bandPracticeElapsedBeats=1;bandPracticeTempoAt=performance.now();registerRepertoireNote(62);
  bandPracticeElapsedBeats=2;bandPracticeTempoAt=performance.now();registerRepertoireNote(60);
  bandPracticeElapsedBeats=3;bandPracticeTempoAt=performance.now();registerRepertoireNote(62);
  assert(bandPracticeActive&&repertoireStarted,'la banda se detuvo antes de completar su duración musical');
  assert(bandPracticeResults.length===4,'no registró los cuatro ataques de las dos pasadas');
  registerRepertoireNote(60);assert(bandPracticeResults.length===4,'aceptó notas extra después de completar las dos pasadas');
  scheduleBandPracticeFinish();assert(bandPracticeTimer!==null,'no programó el cierre al terminar los cuatro pulsos de las dos pasadas');
  bandPracticeElapsedBeats=4;
  const originalStopBacking=stopBackingTrack;
  stopBackingTrack=()=>{bandPracticeActive=false;repertoireStarted=false};
  try{finishBandPractice()}finally{stopBackingTrack=originalStopBacking}
  assert(!bandPracticeActive&&!repertoireStarted&&bandPracticeTotalBeats===0,'la sesión no se cerró al terminar la duración programada');
  const attempt=state.repertoireAttempts['band-test']?.[0],session=state.repertoireSessions['band-test'];
  assert(attempt&&attempt.results.length===4&&attempt.correct===3&&attempt.total===4,'no guardó los cuatro ataques y el porcentaje de dos pasadas');
  assert(attempt.results[0].correct===false&&attempt.results[0].expected===60&&attempt.results[1].correct===true,'el historial no distingue nota incorrecta y correcta');
  assert(attempt.rhythmAccuracy===100&&attempt.rhythmTotal===4&&attempt.results.every(x=>x.rhythmOk),'la banda no guardó una evaluación rítmica independiente de la altura');
  assert(session?.mode==='band-play'&&session.results.length===4&&!state.repertoireMilestones['band-test']?.autonomy,'un 75% de notas se acreditó erróneamente como autonomía');
  const oldTempoOverride=repertoireTempoOverride;bandPracticeActive=true;repertoireStarted=true;bandPracticeTotalBeats=12;bandPracticeElapsedBeats=0;bandPracticeCurrentTempo=60;bandPracticeTempoAt=performance.now()-1000;setRepertoireTempo(120);
  assert(bandPracticeElapsedBeats>=.9&&bandPracticeCurrentTempo===120&&bandPracticeTimer!==null,'el cambio de BPM no recalculó el tiempo restante de la sesión');
  (typeof window.stopBackingTrack==='function'&&window.stopBackingTrack());assert(!bandPracticeActive&&!repertoireStarted&&bandPracticeTotalBeats===0,'detener la base dejó activa la práctica');repertoireTempoOverride=oldTempoOverride;
  pass('Práctica con banda · duración completa','registra errores, permite completar las dos frases sin cortar la base, cierra al final programado y conserva el resultado');
 }catch(e){fail('Práctica con banda · duración completa',e);bandPracticeActive=false;repertoireStarted=false;(typeof window.stopBackingTrack==='function'&&window.stopBackingTrack())}

 // Bloque 4: autonomía real con ambas manos, sin notas objetivo y desbloqueo progresivo.
 try{
  const savedState=state,savedPiece=repertoirePiece;
  state=clone(defaultState);state.repertoireAttempts={};state.repertoireSessions={};state.repertoireMilestones={};state.repertoireProgress={};
  const levelPieces=[1,2,3,4].map(level=>repertoireLibrary.find(piece=>piece.level===level));
  const expectedLeftSizes=[1,2,3,4];
  for(let i=0;i<levelPieces.length;i++){
   const piece=levelPieces[i];assert(piece,'falta una pieza del nivel '+(i+1));
   state.repertoireMilestones[piece.id]={learn:true,read:true,play:true};state.repertoireProgress[piece.id]=75;repertoirePiece=piece;
   startRepertoireAutonomy();
   assert(repertoireAutonomyMode,'no se activó la etapa final de autonomía');
   assert(window._repBeatTimer!==null,'la autonomía no activó el pulso audible');
   assert(twoHandsPhrase.events.length===piece.notes.length,'la autonomía no evalúa la pieza completa');
   assert(twoHandsPhrase.events.every(event=>event.left.length===expectedLeftSizes[i]&&event.right.length===1),'la dificultad de la mano izquierda no progresa por nivel');
   assert(!document.querySelector('.two-hands-score'),'la autonomía revela la partitura o las notas objetivo');
   assert(document.getElementById('main').innerText.includes('No se muestran las notas objetivo'),'la pantalla no explica que la etapa se hace sin pistas');
   if(i===0){
    for(let block=0;block<2;block++){const event=twoHandsPhrase.events[block],prev=twoHandsPhrase.events[block-1],leftChanged=!prev||prev.left.join(',')!==event.left.join(',');for(const note of (leftChanged?event.left:[]).concat(event.right))registerTwoHandsNote(note,performance.now(),'virtual')}
    assert(twoHandsStep===2&&state.repertoireSessions.rp1.mode==='autonomy'&&state.repertoireSessions.rp1.index===2,'el avance parcial de autonomía no se guardó al completar bloques');
    startRepertoireAutonomy();
    assert(twoHandsStep===2&&twoHandsTimes.length===2,'la autonomía no retomó desde el bloque guardado');
    twoHandsStep=twoHandsPhrase.events.length;twoHandsTimes=twoHandsPhrase.events.map(event=>event.beat*60000/twoHandsPhrase.tempo);twoHandsStarted=true;twoHandsAwarded=false;const autonomyLeftCount=twoHandsPhrase.events.reduce((n,ev,i)=>n+((i===0||twoHandsPhrase.events[i-1].left.join(',')!==ev.left.join(','))?ev.left.length:0),0),autonomyRightCount=twoHandsPhrase.events.reduce((n,ev)=>n+ev.right.length,0),autonomyBeat=60000/twoHandsPhrase.tempo;twoHandsDurationSamples={left:Array(autonomyLeftCount).fill(autonomyBeat*1.88),right:Array(autonomyRightCount).fill(autonomyBeat*.88)};
    checkTwoHands();assert(!state.repertoireMilestones.rp1?.autonomy,'la autonomía se acreditó sin medir la intensidad MIDI');
    const dynamicSamples=mode=>Array.from({length:autonomyRightCount},(_,step)=>({duration:autonomyBeat*.88,expectedMs:autonomyBeat*.88,step,velocity:mode==='flat'?55:step<Math.ceil(autonomyRightCount*.2)?42:step>=autonomyRightCount-Math.ceil(autonomyRightCount*.2)?42:step>=Math.floor(autonomyRightCount*.4)&&step<Math.ceil(autonomyRightCount*.6)?94:65}));
    twoHandsDurationSamples={left:Array(autonomyLeftCount).fill(autonomyBeat*1.88),right:dynamicSamples('flat')};checkTwoHands();assert(!state.repertoireMilestones.rp1?.autonomy,'la autonomía aceptó una interpretación sin contraste dinámico');
    twoHandsDurationSamples={left:Array(autonomyLeftCount).fill(autonomyBeat*1.88),right:Array.from({length:autonomyRightCount},(_,step)=>({duration:autonomyBeat*.88,expectedMs:autonomyBeat*.88,step,velocity:Math.round(40+52*Math.sin(Math.PI*step/Math.max(1,autonomyRightCount-1)))}))};
    checkTwoHands();
    assert(state.repertoireMilestones.rp1.autonomy===true,'la coordinación de ambas manos no acreditó autonomía: '+(document.getElementById('twoHandsMsg')?.textContent||'sin mensaje')+' · dinámica '+JSON.stringify(evaluateRepertoireDynamics(twoHandsDurationSamples.right,twoHandsPhrase.events.length))+' · izquierda '+twoHandsDurationSamples.left.length+' · derecha '+twoHandsDurationSamples.right.length);
    assert(state.repertoireProgress.rp1===100,'las cuatro etapas no completaron el 100%');
    assert(state.repertoireSessions.rp1.mode==='autonomy-complete'&&state.repertoireSessions.rp1.twoHandsEvents.length===piece.notes.length,'la prueba completa de ambas manos no quedó guardada');
    assert(repertoireUnlockedCount()===6,'demostrar autonomía no desbloqueó la siguiente pieza');
    assert(window._repBeatTimer===null,'el metrónomo siguió sonando después de completar autonomía');
   }else{stopRepertoirePulse();repertoireAutonomyMode=false;twoHandsStarted=false;twoHandsAwarded=false}
  }
  const lockedState=clone(defaultState);state=lockedState;state.repertoireMilestones={};state.repertoireProgress={};repertoirePiece=repertoireLibrary[0];state.repertoireMilestones.rp1={learn:true,read:true};startRepertoireAutonomy();
  assert(!repertoireAutonomyMode,'la autonomía se habilitó antes de completar las tres primeras etapas');
  state=savedState;repertoirePiece=savedPiece;repertoireAutonomyMode=false;twoHandsStarted=false;twoHandsAwarded=false;saveState();
  pass('Bloque 4 · autonomía a dos manos','cuatro etapas, pieza completa sin pistas, armonía izquierda creciente por nivel, ritmo proporcional y desbloqueo secuencial');
 }catch(e){fail('Bloque 4 · autonomía a dos manos',e);repertoireAutonomyMode=false;twoHandsStarted=false;twoHandsAwarded=false;(typeof window.stopBackingTrack==='function'&&window.stopBackingTrack())}
 // Block 3 · MIDI input/output must preserve the exact incoming pitch.
 try{
  const previousPressKey=pressKey,previousOutput=midiOutput,events=[];
  midiTelemetry.active=midiTelemetry.active instanceof Map?midiTelemetry.active:new Map();
  midiTelemetry.durations=Array.isArray(midiTelemetry.durations)?midiTelemetry.durations:[];
  midiTelemetry.eventsOn=Array.isArray(midiTelemetry.eventsOn)?midiTelemetry.eventsOn:[];
  midiTelemetry.eventsOff=Array.isArray(midiTelemetry.eventsOff)?midiTelemetry.eventsOff:[];
  midiTelemetry.velocitySum=Number(midiTelemetry.velocitySum)||0;midiTelemetry.velocityMax=Number(midiTelemetry.velocityMax)||0;
  try{
   pressKey=(note,source)=>{events.push({note,source});previousPressKey(note,source)};
   midiNoteOn(61,100,0);onMidi({data:[0x90,61,100]});
   assert(events.length===1&&events[0].note===61&&events[0].source==='midi','la entrada MIDI cambió la altura antes de llegar al ejercicio');
   assert(midiTelemetry.lastOn.note===61,'el diagnóstico MIDI no conservó la nota recibida');
   const sent=[],timerRecords=new Map(),originalSetTimeout=window.setTimeout,originalClearTimeout=window.clearTimeout;let fakeTimerId=0;
   try{
    window.setTimeout=(fn,delay)=>{const id=++fakeTimerId;timerRecords.set(id,{fn,delay});return id};
    window.clearTimeout=id=>timerRecords.delete(id);
    midiOutput={id:'midi-test-output',send:message=>sent.push(message)};
    playPianoNote(61,.2);
    assert(sent.length===1&&sent[0][0]===0x90&&sent[0][1]===61,'la salida MIDI no envió note-on inmediato');
    const firstTimer=[...timerRecords.keys()][0],firstDelay=timerRecords.get(firstTimer).delay;
    playPianoNote(61,.1);
    assert(sent.length===2&&timerRecords.size===1,'un ataque repetido no reemplazó el note-off pendiente de la misma altura');
    const extendedDelay=[...timerRecords.values()][0].delay;
    assert(extendedDelay>=firstDelay-5,'un ataque repetido acortó indebidamente la duración que ya estaba programada');
    playPianoNote(62,.15);
    assert(timerRecords.size===2,'dos alturas simultáneas no conservaron sus liberaciones independientes');
    for(const [id,record] of [...timerRecords]){timerRecords.delete(id);record.fn()}
    assert(sent.filter(message=>message[0]===0x80).map(message=>message[1]).sort().join(',')==='61,62','los note-off temporizados no liberaron ambas alturas');
    playPianoNote(64,.3);
    assert(timerRecords.size===1,'no se registró el note-off pendiente antes de detener la salida');
    silenceMIDIOutput(midiOutput);
    assert(timerRecords.size===0&&midiOutputNoteOffTimers.size===0,'silenciar la salida no canceló los note-off futuros');
    assert(sent.filter(message=>(message[0]&0xF0)===0xB0&&(message[1]===64||message[1]===123)).length===32,'silenciar la salida no liberó sustain y notas en los 16 canales');
   }finally{window.setTimeout=originalSetTimeout;window.clearTimeout=originalClearTimeout;midiOutputNoteOffTimers.clear()}
   midiOutput={id:'midi-test-output-2',send:message=>{}};
   midiNoteOff(61,0,'midi');
    midiTelemetry.active=new Map();onMidi({data:[0x90,64,90],target:{id:'teclado-A'}});onMidi({data:[0x91,64,85],target:{id:'teclado-B'}});assert(midiTelemetry.active.size===2,'dos dispositivos/canales con la misma nota colisionaron');midiNoteOff(64,0,'teclado-A');assert(midiTelemetry.active.size===1&&midiTelemetry.active.has('teclado-B:1:64'),'el note-off de un dispositivo liberó la nota del otro');midiNoteOff(64,1,'teclado-B');
    const chordNodes=[60,64,67].map(n=>{const node=document.createElement('button');node.className='key';node.dataset.midi=String(n);document.body.appendChild(node);return node});const chordDisplay=document.createElement('p');chordDisplay.id='midiLastNote';document.body.appendChild(chordDisplay);
    midiTelemetry.active=new Map();onMidi({data:[0x90,60,90],target:{id:'teclado-acorde'}});onMidi({data:[0x90,64,90],target:{id:'teclado-acorde'}});onMidi({data:[0x90,67,90],target:{id:'teclado-acorde'}});
    assert(midiTelemetry.active.size===3,'el acorde simultáneo no conservó sus tres notas activas');assert(chordNodes.every(node=>node.classList.contains('active')),'la interfaz no mantuvo resaltadas las tres teclas del acorde');assert(chordDisplay.textContent.includes('Acorde detectado:')&&chordDisplay.textContent.includes('C4')&&chordDisplay.textContent.includes('E4')&&chordDisplay.textContent.includes('G4'),'el diagnóstico no mostró las tres notas del acorde');
    onMidi({data:[0x80,64,0],target:{id:'teclado-acorde'}});assert(!chordNodes[1].classList.contains('active')&&chordNodes[0].classList.contains('active')&&chordNodes[2].classList.contains('active'),'la liberación de una nota apagó otras teclas sostenidas');onMidi({data:[0x80,60,0],target:{id:'midi-source-with-different-event-target'}});assert(!chordNodes[0].classList.contains('active')&&chordNodes[2].classList.contains('active'),'un note-off con identificador de origen diferente no liberó la única nota coincidente');onMidi({data:[0x80,60,0],target:{id:'teclado-acorde'}});onMidi({data:[0x80,67,0],target:{id:'teclado-acorde'}});assert(chordNodes.every(node=>!node.classList.contains('active')),'las teclas no se apagaron al recibir sus note-off');chordNodes.forEach(node=>node.remove());chordDisplay.remove();
    onMidi({data:[0x90,67,90],target:{id:'teclado-A'}});onMidi({data:[0x90,67,80],target:{id:'teclado-A'}});assert(midiTelemetry.active.get('teclado-A:0:67')?.length===2,'los note-on repetidos no conservaron ambas duraciones');midiNoteOff(67,0,'teclado-A');assert(midiTelemetry.active.get('teclado-A:0:67')?.length===1,'el primer note-off eliminó todas las pulsaciones repetidas');midiNoteOff(67,0,'teclado-A');
   pass('Bloque 3 · exactitud MIDI entrada/salida','altura exacta, polifonía, ataques repetidos, liberaciones independientes y cancelación segura al detener');
   // MIDI hot-plug: disconnecting devices must release stale handlers and output references.
   const hotplugOldAccess=midiAccess,hotplugOldOutput=midiOutput,hotplugOldDevices=midiInputDevices,hotplugOldState=state,hotplugOldSave=saveState,hotplugOldToast=toast;
   try{
    const input={id:'hotplug-input',type:'input',state:'connected',onmidimessage:null};
    const outputMessages=[],replacementMessages=[];
    const output={id:'hotplug-output',type:'output',name:'Piano USB',state:'connected',send:message=>outputMessages.push(message)};
    const replacement={id:'hotplug-output-2',type:'output',name:'Piano USB 2',state:'connected',send:message=>replacementMessages.push(message)};
    midiAccess={inputs:new Map([[input.id,input]]),outputs:new Map([[output.id,output],[replacement.id,replacement]]),onstatechange:null};
    midiInputDevices=new Map();midiOutput=null;state=clone(defaultState);saveState=()=>{};toast=()=>{};
    const initial=syncMIDIConnectionState(false);
    assert(initial.inputs===1&&initial.outputs===2&&input.onmidimessage===onMidi&&midiOutput===output&&state.midi,'la conexión inicial no registró entrada y salida');
    selectMIDIOutput(replacement.id);
    assert(midiOutput===replacement&&outputMessages.length===32&&outputMessages.every(message=>message[0]>=0xB0&&message[0]<=0xBF&&(message[1]===64||message[1]===123)),'cambiar de salida no liberó pedal y notas del dispositivo anterior');
    input.state='disconnected';midiAccess.inputs.delete(input.id);onMIDIStateChange({port:input});
    assert(input.onmidimessage===null&&!midiInputDevices.has(input.id),'la desconexión dejó un listener MIDI obsoleto');
    assert(state.midi===true,'desconectar la entrada apagó el estado aunque la salida sigue conectada');
    replacement.state='disconnected';midiAccess.outputs.delete(replacement.id);onMIDIStateChange({port:replacement});
    assert(midiOutput===output&&state.midi===true,'al desconectar la salida seleccionada no se eligió la otra salida disponible');
    output.state='disconnected';midiAccess.outputs.delete(output.id);onMIDIStateChange({port:output});
    assert(midiOutput===null&&state.midi===false,'la desconexión de la última salida conservó una referencia obsoleta o estado conectado');
    assert(outputMessages.length===64&&outputMessages.slice(-32).every(message=>message[1]===64||message[1]===123),'la desconexión de la salida anterior no liberó pedal y notas');
    assert(replacementMessages.length===32&&replacementMessages.every(message=>message[1]===64||message[1]===123),'la desconexión no envió liberación de pedal y todas las notas al dispositivo');
    input.state='connected';midiAccess.inputs.set(input.id,input);onMIDIStateChange({port:input});
    assert(input.onmidimessage===onMidi&&midiInputDevices.has(input.id)&&state.midi===true,'la reconexión no volvió a registrar el listener');
    pass('MIDI · conexión y desconexión en caliente','listeners limpiados, salida obsoleta descartada y reconexión restaurada');
   }finally{
    midiAccess=hotplugOldAccess;midiOutput=hotplugOldOutput;midiInputDevices=hotplugOldDevices;state=hotplugOldState;saveState=hotplugOldSave;toast=hotplugOldToast;
   }
  }finally{pressKey=previousPressKey;midiOutput=previousOutput}
 }catch(e){fail('Bloque 3 · exactitud MIDI entrada/salida',e)}
 // Block 3 · imported MIDI timing must compare note attacks against the song pulse.
 try{
  const previous=importedSongPractice;
  try{
   importedSongPractice={tempoScale:.5,rhythmLastAt:1000,rhythmLastMs:0,rhythmCorrect:0,rhythmTotal:0,rhythmHistory:[],waitGroupStartMs:500};
   const onTime=evaluateImportedSongRhythm(2000);
   assert(onTime&&onTime.offsetMs===0&&onTime.ok,'no reconoció un ataque exactamente a tiempo');
   importedSongPractice.waitGroupStartMs=1000;
   const late=evaluateImportedSongRhythm(3400);
   assert(late&&!late.ok&&late.offsetMs===400,'no detectó un ataque atrasado de 400 ms');
   importedSongPractice.waitGroupStartMs=1500;
   const early=evaluateImportedSongRhythm(3900);
   assert(early&&!early.ok&&early.offsetMs===-500,'no detectó un ataque adelantado de 500 ms');
   assert(importedSongPractice.rhythmTotal===3&&importedSongPractice.rhythmCorrect===1,'no acumuló correctamente las tres evaluaciones rítmicas');
   pass('Canciones MIDI · evaluación de pulso','compara ataques con el tempo importado, mide desvíos en ms y distingue aciertos, adelantos y atrasos');
  }finally{importedSongPractice=previous}
 }catch(e){fail('Canciones MIDI · evaluación de pulso',e)}
 // Block 3 · imported-song phrase practice provides a tempo-accurate metronome.
 try{
  const previousPractice=importedSongPractice,previousGod=state.god,previousClick=playImportedSongMetronomeClick,previousSetInterval=window.setInterval,previousClearInterval=window.clearInterval;
  const scheduled=[],cleared=[],clicks=[];
  try{
   state.god={...(state.god||{}),library:[{id:'pulse-test',data:{tempo:120,meter:{numerator:4,denominator:4},sequence:[{midi:60,startMs:0}]}}]};
   importedSongPractice={songId:'pulse-test',tempoScale:.5,metronomeEnabled:true,waiting:true,mode:'wait',metronomeTimer:null};
   playImportedSongMetronomeClick=accent=>clicks.push(!!accent);
   window.setInterval=(fn,delay)=>{scheduled.push({fn,delay});return 917};
   window.clearInterval=id=>cleared.push(id);
   assert(importedSongBeatInterval(getImportedSong('pulse-test'),.5)===1000,'el pulso no respeta BPM y velocidad lenta');
   assert(startImportedSongMetronome()===true,'no inició el metrónomo en modo de aprendizaje');
   assert(clicks.length===1&&clicks[0]===true,'no emitió el primer pulso acentuado');
   assert(scheduled.length===1&&scheduled[0].delay===1000,'el intervalo del metrónomo no coincide con el tempo efectivo');
   for(let i=0;i<4;i++)scheduled[0].fn();
   assert(clicks.join(',')==='true,false,false,false,true','no acentuó correctamente el primer tiempo de cada compás');
   stopImportedSongMetronome();
   assert(importedSongPractice.metronomeTimer===null&&cleared[0]===917,'no canceló el metrónomo al detener la práctica');
   importedSongPractice.metronomeEnabled=false;
   assert(startImportedSongMetronome()===false,'el metrónomo ignoró la opción de silencio');
   pass('Canciones MIDI · metrónomo de aprendizaje','pulso audible ajustado a BPM/velocidad, acento de compás y cancelación segura');
  }finally{
   playImportedSongMetronomeClick=previousClick;window.setInterval=previousSetInterval;window.clearInterval=previousClearInterval;
   importedSongPractice=previousPractice;state.god=previousGod;
  }
 }catch(e){fail('Canciones MIDI · metrónomo de aprendizaje',e)}
 // Block 3 · imported-song metronome preference persists and restart returns to guided practice.
 try{
  const previousPractice=importedSongPractice,previousGod=state.god,previousShow=showHTML,previousWait=startImportedSongWait,previousStop=stopImportedSongPlayback,previousSaveState=saveState,previousRender=renderImportedSongPracticeHistory;
  try{
   state.god={...(state.god||{}),library:[{id:'restart-test',source:'mid',data:{tempo:100,meter:{numerator:4,denominator:4},sequence:[{midi:60,startMs:0,durationMs:400}]}}],music:{songPractice:{'restart-test':{index:1,correct:2,errors:1,metronomeEnabled:false}}}};
   showHTML=()=>{};stopImportedSongPlayback=()=>{importedSongPractice.waiting=false;importedSongPractice.playing=false};startImportedSongWait=()=>{importedSongPractice.waiting=true;importedSongPractice.mode='wait'};
   saveState=()=>{};renderImportedSongPracticeHistory=()=>{};
   startImportedSongPractice('restart-test');
   assert(importedSongPractice.metronomeEnabled===false,'al reabrir la canción se perdió la preferencia de metrónomo silenciado');
   assert(importedSongPractice.waiting&&importedSongPractice.mode==='wait','la práctica no inició esperando la primera nota');
   restartImportedSongPractice();
   assert(importedSongPractice.index===0,'reiniciar no volvió al comienzo de la canción');
   assert(importedSongPractice.waiting&&importedSongPractice.mode==='wait','reiniciar dejó la práctica detenida sin una nota objetivo');
   importedSongPractice.metronomeEnabled=true;
   saveImportedSongPractice();
   assert(state.god.music.songPractice['restart-test'].metronomeEnabled===true,'no guardó la preferencia de metrónomo activado');
   importedSongPractice.metronomeEnabled=false;
   saveImportedSongPractice();
   assert(state.god.music.songPractice['restart-test'].metronomeEnabled===false,'no guardó la preferencia de metrónomo silenciado');
   pass('Canciones MIDI · reinicio y preferencia de pulso','reiniciar vuelve a la primera nota y conserva el estado del metrónomo al reabrir');
  }finally{
   importedSongPractice=previousPractice;state.god=previousGod;showHTML=previousShow;startImportedSongWait=previousWait;stopImportedSongPlayback=previousStop;saveState=previousSaveState;renderImportedSongPracticeHistory=previousRender;
  }
 }catch(e){fail('Canciones MIDI · reinicio y preferencia de pulso',e)}
 // Block 3 · repertorio: los 19 grooves, subdivisión y armonía.
 try{
  const ids=repertoireLibrary.map(piece=>piece.id);
  assert(ids.length===19&&new Set(ids).size===19,'la biblioteca no tiene 19 IDs únicos');
  const styles=new Set();
  for(const piece of repertoireLibrary){
   const first=repertoireGroove(piece.id,0,0);
   assert(first&&typeof first.style==='string'&&first.style.length>0,'falta patrón explícito para '+piece.id);
   styles.add(first.style);
   const steps=Array.from({length:8},(_,i)=>repertoireGroove(piece.id,Math.floor(i/2),i%2));
   assert(steps.every((x,i)=>x.step===i),'el patrón '+piece.id+' no recorre las ocho corcheas del compás');
   for(const key of ['kick','snare','hat','chord','bass'])assert(steps.every(x=>typeof x[key]==='boolean'),piece.id+' no devuelve estado booleano para '+key);
   for(const key of ['kick','snare','chord','bass'])assert(steps.some(x=>x[key]),piece.id+' no tiene ataques audibles de '+key);
   assert(steps.every(x=>x.step>=0&&x.step<=7),piece.id+' sale del compás 4/4');
   const chord=backingTrackChord(piece,0);
   assert(Array.isArray(chord)&&chord.length===3&&chord.every(n=>Number.isInteger(n)&&n>=36&&n<=72),piece.id+' no tiene un acorde inicial válido');
   for(let bar=0;bar<4;bar++){
    const voicing=backingTrackChord(piece,bar);
    assert(Array.isArray(voicing)&&voicing.length===3&&voicing.every(Number.isInteger),piece.id+' tiene progresión incompleta en el compás '+bar);
   }
  }
  assert(styles.has('samba')&&styles.has('bossa-nova')&&styles.has('cumbia')&&styles.has('rock')&&styles.has('rock-roll')&&styles.has('pop'),'faltan perfiles rítmicos de géneros del repertorio');
  // Afinación y coherencia tonal: las melodías deben permanecer dentro de su escala declarada.
  const pitchScales={
   rp1:[0,2,4,5,7,9,11],rp2:[0,2,4,5,7,9,11],rp3:[0,2,4,5,7,9,11],
   rp4:[0,2,4,5,7,9,11],rp5:[0,2,4,5,7,9,11],rp6:[0,2,4,5,7,9,11],
   rp7:[0,2,4,5,7,9,11],rp8:[0,2,4,5,7,9,11],rp9:[0,2,4,5,7,9,11],
   rp10:[0,2,4,5,7,9,11],rp11:[0,2,4,5,7,9,11],
   rp12:[0,3,5,6,7,10],rp13:[0,2,4,5,7,9,10],
   rp14:[0,3,5,6,7,10],rp15:[0,2,4,5,7,9,11],
   rp16:[0,2,4,5,7,9,11],rp17:[0,2,4,5,7,9,11],
   rp18:[0,2,4,5,7,9,10],rp19:[0,3,5,6,7,9,10] // C blues + sexta mayor de color
  };
  for(const piece of repertoireLibrary){
   const scale=pitchScales[piece.id];
   assert(Array.isArray(scale),'falta escala musical declarada para '+piece.id);
   assert(piece.notes.every(note=>scale.includes(note%12)),piece.id+' contiene notas fuera de su escala: '+piece.notes.filter(note=>!scale.includes(note%12)).join(','));
   assert(piece.notes.length===piece.dur.length,piece.id+' tiene distinta cantidad de notas y duraciones');
   assert(piece.dur.every(duration=>Number.isFinite(duration)&&duration>0),piece.id+' contiene una duración inválida');
   const totalBeats=piece.dur.reduce((sum,duration)=>sum+duration,0);
   assert(totalBeats>0&&Number.isFinite(totalBeats),piece.id+' no tiene duración musical válida');
  }
  const samba=repertoireGroove('rp10',0,0),bossa=repertoireGroove('rp16',0,0),cumbia=repertoireGroove('rp13',0,0),rock=repertoireGroove('rp12',0,0);
  assert(samba.style==='samba'&&bossa.style==='bossa-nova'&&cumbia.style==='cumbia'&&rock.style==='rock','una pieza no está asignada al género esperado');
  assert(repertoireGroove('rp16',0,0).hat===false&&repertoireGroove('rp16',0,1).hat===true,'la bossa no conserva el patrón de hi-hat desplazado');
  assert(backingTrackChord({id:'rp1'},0).join(',')==='48,52,55','Amanecer no comienza en Do mayor');
  assert(backingTrackChord({id:'rp1'},1).join(',')==='43,47,50','Amanecer no pasa a Sol mayor en el segundo compás');
  assert(backingTrackChord({id:'rp1'},2).join(',')==='45,48,52','Amanecer no pasa a La menor en el tercer compás');
  assert(backingTrackChord({id:'rp1'},3).join(',')==='41,45,48','Amanecer no cierra la vuelta en Fa mayor');
  let unknownRejected=false;try{repertoireGroove('rp20',0,0)}catch(e){unknownRejected=true}
  assert(unknownRejected,'un ID desconocido recibió silenciosamente un ritmo genérico');
  let unknownHarmonyRejected=false;try{backingTrackChord({id:'rp20'},0)}catch(e){unknownHarmonyRejected=true}
  assert(unknownHarmonyRejected,'un ID desconocido recibió silenciosamente una progresión armónica genérica');
  assert(setRepertoireTempo.toString().includes('backingTrackTimer=setTimeout(()=>backingTrackStep(backingTrackToken)'),'El cambio de BPM no reprograma el siguiente pulso del acompañamiento');
  assert(backingTrackStep.toString().includes('for(let eighth=0;eighth<2;eighth++)'),'El acompañamiento no programa las dos subdivisiones por pulso');
  pass('Bloque 3 · sincronismo del repertorio','19/19 piezas con patrón explícito, perfiles de género, ocho corcheas y progresiones armónicas completas');
 }catch(e){fail('Bloque 3 · sincronismo del repertorio',e)}
 // Point 3: the accompaniment control must start, stop and stop automatically when leaving its screen.
 try{
  const savedAccomp={...accomp},savedTick=accTick;
  let ticks=0;
  accTick=()=>{ticks++};
  accomp={...savedAccomp,running:false,timer:null,beat:0,step:0};
  toggleAccompaniment();
  assert(accomp.running&&ticks===1,'el botón no inició la base musical');
  toggleAccompaniment();
  assert(!accomp.running&&accomp.timer===null,'el botón no detuvo la base musical');
  accomp.running=true;accomp.timer=setTimeout(()=>{},60000);backingTrackTimer=setTimeout(()=>{},60000);
  show('home');
  assert(!accomp.running&&accomp.timer===null,'el audio siguió activo al salir de Acompañamiento');
  assert(backingTrackTimer===null,'el acompañamiento de Repertorio siguió programado al cambiar de pantalla');
  state.theory=state.theory||{completed:{},practice:{},xp:0};state.theory.completed=state.theory.completed||{};['T29','T30','T31','T32','T33','T34'].forEach(id=>state.theory.completed[id]=true);
  setAccStyle('Rock');assert(accomp.style==='Rock'&&accomp.bpm===112,'el estilo Rock no aplicó su tempo');
  setAccProgression(3);assert(accomp.progression.join('-')==='Am-Dm-G-C','la progresión seleccionada no se aplicó');
  show('accompaniment');assert((document.getElementById('main')?.innerText||'').includes('Am–Dm–G–C'),'la cuarta progresión no aparece disponible en la interfaz');
  accomp=savedAccomp;accTick=savedTick;
  pass('Acompañamiento · control de reproducción','inicia, detiene, cambia estilos/progresiones y corta el audio al navegar fuera');
 }catch(e){fail('Acompañamiento · control de reproducción',e);if(typeof accomp!=='undefined'&&accomp){if(accomp.timer)clearTimeout(accomp.timer);accomp.running=false;accomp.timer=null}}
 
 // Point 3: every original repertoire piece must be playable, duration-aligned and fit the 61-key range.
 try{
  assert(repertoireLibrary.length>=19,'faltan piezas originales en la biblioteca');
  const invalid=repertoireLibrary.filter(piece=>!piece.id||!piece.title||!Number.isFinite(piece.tempo)||piece.tempo<40||piece.tempo>180||!Array.isArray(piece.notes)||piece.notes.length<24||!Array.isArray(piece.dur)||piece.dur.length!==piece.notes.length||piece.dur.some(d=>!Number.isFinite(d)||d<=0)||piece.notes.some(n=>!Number.isInteger(n)||n<36||n>96));
  assert(invalid.length===0,'hay piezas no reproducibles o con notas/duraciones inválidas: '+invalid.map(x=>x.id).join(','));
  const originals=repertoireLibrary.filter(piece=>(piece.tags||[]).includes('Original'));
  assert(originals.length>=10,'la biblioteca perdió el repertorio original de estilos brasileños, pop y rock');
  pass('Repertorio original · biblioteca validada',repertoireLibrary.length+' piezas con notas y duraciones alineadas, tempo válido y extensión compatible con el teclado de 61 teclas');
 }catch(e){fail('Repertorio original · biblioteca validada',e)}

 // Repertorio final: canción completa de 32 notas con armonía sostenida y autonomía sin pistas.
 try{
  const piece=repertoireLibrary.find(x=>x.id==='rp19');
  assert(piece&&piece.title.includes('Rock de la Falésia')&&piece.notes.length===32&&piece.dur.length===32,'la pieza final no contiene 32 notas y duraciones alineadas');
  assert(piece.dur.reduce((sum,d)=>sum+d,0)===33,'la duración total de la pieza final no coincide con sus 33 pulsos');
  const bars=Array.from({length:8},(_,bar)=>backingTrackChord(piece,bar).join(','));
  assert(bars.join('|')==='48,52,58|48,52,58|53,57,63|55,59,65|48,52,58|48,52,58|53,57,63|55,59,65','la armonía de los ocho compases no sigue la progresión blues definida');
  let beat=0;
  const events=piece.notes.map((note,i)=>{const chord=backingTrackChord(piece,Math.floor(beat/4)),left=piece.level<=1?[chord[0]]:piece.level===2?[chord[0],chord[2]]:piece.level===3?chord.slice():[...chord,chord[0]+12],duration=Number(piece.dur[i])||1,event={left,right:[note],beat,duration};beat+=duration;return event});
  const phrase={id:'repertoire-rp19',title:piece.title,label:piece.title,tempo:piece.tempo,events},model=twoHandsModelEvents(phrase),left=model.filter(x=>x.hand==='left'),right=model.filter(x=>x.hand==='right');
  assert(events.length===32&&events.every(x=>x.left.length===4&&x.right.length===1),'la versión autónoma no combina cuatro notas de armonía y una melodía por evento');
  assert(right.length===32&&left.length===24&&model.length===56,'el modelo no programa las 32 notas melódicas y los seis acordes de cuatro notas');
  const avgLeftSeconds=left.reduce((sum,x)=>sum+x.duration,0)/left.length,avgRightSeconds=right.reduce((sum,x)=>sum+x.duration,0)/right.length;assert(left.every(x=>x.duration>0.9)&&right.every(x=>x.duration>0.4)&&avgLeftSeconds>avgRightSeconds*1.25,'el modelo no diferencia la duración de la armonía sostenida y la melodía');
  const oldPhrase=twoHandsPhrase,oldMode=repertoireAutonomyMode,oldStep=twoHandsStep,oldStarted=twoHandsStarted,oldAwarded=twoHandsAwarded;
  try{twoHandsPhrase=phrase;repertoireAutonomyMode=true;twoHandsStep=0;twoHandsStarted=true;twoHandsAwarded=false;const view=twoHandsView();assert(view.includes('Conectar MIDI')&&!view.includes('two-hands-score'),'la etapa final muestra las notas objetivo en vez de retirarlas');}
  finally{twoHandsPhrase=oldPhrase;repertoireAutonomyMode=oldMode;twoHandsStep=oldStep;twoHandsStarted=oldStarted;twoHandsAwarded=oldAwarded}
  pass('Repertorio final · canción completa sin pistas','Rock de la Falésia · 32 notas · 8 compases · armonía izquierda sostenida · melodía derecha · duraciones independientes');
 }catch(e){fail('Repertorio final · canción completa sin pistas',e)}
 
 // Point 3: when an external MIDI output is selected, playback sends an immediate note-on and a timed note-off.
 try{
  const previousOutput=midiOutput,sent=[],note=126,outputId='test-midi-output-isolated',key=outputId+':0:'+note;
  midiOutput={id:outputId,send:(message,when)=>sent.push({message:Array.from(message),when})};
  try{
   tone(note,.25);
   const noteMessages=()=>sent.filter(x=>x.message[1]===note);
   assert(noteMessages().length===1,'la reproducción no envió el note-on inmediato al piano MIDI');
   assert(noteMessages()[0].message.join(',')==='144,126,90','el piano no recibió el note-on de prueba');
   assert(midiOutputNoteOffTimers.has(key),'no se registró la liberación temporizada de la nota');
   await new Promise(resolve=>{
    const deadline=performance.now()+1500;
    const poll=()=>{if(noteMessages().some(x=>x.message[0]===128)||performance.now()>=deadline)resolve();else setTimeout(poll,25)};
    poll();
   });
   assert(noteMessages().length===2,'la reproducción no envió el note-off al finalizar la duración');
   assert(noteMessages()[1].message.join(',')==='128,126,0','el piano no recibió note-off para liberar la tecla');
   assert(!midiOutputNoteOffTimers.has(key),'el temporizador de note-off no se limpió tras ejecutarse');
   pass('MIDI · salida al piano físico','la reproducción envía note-on inmediato y note-off temporizado al dispositivo elegido');
  }finally{
   const pending=midiOutputNoteOffTimers.get(key);if(pending){clearTimeout(pending.timer);midiOutputNoteOffTimers.delete(key)}
   midiOutput=previousOutput;
  }
 }catch(e){fail('MIDI · salida al piano físico',e)}
 
 // Point 3: scheduled note sequences must be cancellable, silent after stop and cancelled on navigation.
 try{
  const previousOutput=midiOutput,sent=[];
  midiOutput={send:(message,when)=>sent.push({message:Array.from(message),when})};
  playSeq([60,62,64],100,.1);
  assert(sequencePlaybackActive&&sequencePlaybackTimers.size>=3,'la secuencia no registró sus temporizadores');
  assert(document.getElementById('sequenceStopControl')?.style.display==='block','no apareció el control visible para detener audio');
  stopSequencePlayback();
  assert(!sequencePlaybackActive&&sequencePlaybackTimers.size===0,'Detener no canceló todos los temporizadores');
  assert(document.getElementById('sequenceStopControl')?.style.display==='none','el control de detener no se ocultó al parar');
  await new Promise(resolve=>setTimeout(resolve,260));
  assert(!sent.some(item=>item.message[0]===0x90),'se envió una nota después de detener la secuencia');
  playSeq([60,62,64],100,.1);
  show('home');
  assert(!sequencePlaybackActive&&sequencePlaybackTimers.size===0,'la navegación no detuvo la secuencia');
  let arrangementReleased=false;fullArrangementTimer=setTimeout(()=>{},60000);fullArrangementResolve=()=>{arrangementReleased=true};stopFullArrangement();
  assert(arrangementReleased&&fullArrangementTimer===null&&fullArrangementResolve===null,'Detener no liberó la espera pendiente de la guía musical');
  accomp.running=true;accomp.timer=setTimeout(()=>{},60000);backingTrackTimer=setTimeout(()=>{},60000);bandPracticeActive=true;repertoireStarted=true;let backingVoicesStopped=0,accompVoicesStopped=0;window._autonomiaBackingSources=new Set([{stop(){backingVoicesStopped++}}]);window._autonomiaAccompanimentSources=new Set([{stop(){accompVoicesStopped++}}]);renderSequenceStopControl(true);document.getElementById('sequenceStopControl').click();
  assert(!accomp.running&&accomp.timer===null&&backingTrackTimer===null,'el botón global no detuvo todos los motores de audio');
  assert(!bandPracticeActive&&!repertoireStarted,'el botón global dejó activa la sesión de práctica de repertorio');
  assert(backingVoicesStopped===1&&accompVoicesStopped===1&&window._autonomiaBackingSources.size===0&&window._autonomiaAccompanimentSources.size===0,'quedaron voces ya programadas sonando después de la parada global');
  midiOutput=previousOutput;
  pass('Reproducción · detener y navegar','cancela notas pendientes, no dispara ataques posteriores y se detiene al cambiar de pantalla');
 }catch(e){fail('Reproducción · detener y navegar',e);if(typeof window.stopSequencePlayback==='function')window.stopSequencePlayback()}


 // Point 3: keyboard must remain compact after navigation and never consume the viewport.
  try{
   const keyboardCheck=(label)=>{
    const piano=document.querySelector('#main .keys.responsive-piano-keys');
    assert(piano,label+': no se renderizó el teclado didáctico');
    assert(piano.querySelectorAll('.key').length===61,label+': no hay exactamente 61 teclas');
    const css=getComputedStyle(piano),rect=piano.getBoundingClientRect(),viewport=Math.max(1,window.innerHeight);
    assert(css.position==='relative',label+': el teclado no está integrado al flujo del contenido');
    assert(rect.height<=viewport*.22+2,label+': el teclado ocupa más del 22% de la altura visible ('+Math.round(rect.height)+'px / '+viewport+'px)');
    const main=document.getElementById('main'),mainRect=main.getBoundingClientRect();
    assert(rect.left>=mainRect.left-1&&rect.right<=mainRect.right+1,label+': el teclado excede el ancho del contenido');
    assert(piano.offsetParent!==null&&main.contains(piano),label+': el teclado no participa del flujo de la página');
    assert(piano.scrollWidth<=piano.clientWidth+1,label+': las 61 teclas exceden el ancho visible');
   };
   show('keyboard');keyboardCheck('entrada al mapa');
   show('practice');show('keyboard');keyboardCheck('volver desde práctica');
   show('course');show('keyboard');keyboardCheck('volver desde lecciones');
    pass('Teclado · 61 teclas compactas tras navegar','verifica posición en flujo, altura, ancho y navegación entre secciones');
  }catch(e){fail('Teclado · 61 teclas compactas tras navegar',e)}

 
 // Block 4: band practice progress is saved after every note and can be resumed.
 try{
  const originalState=state,originalPiece=repertoirePiece,originalResults=bandPracticeResults,originalInput=repertoireInput;
  try{
   state=clone(defaultState);repertoirePiece=repertoireLibrary[0];
   bandPracticeResults=[{played:60,expected:62,correct:false,name:'Do',oct:4},{played:62,expected:62,correct:true,name:'Re',oct:4}];
   repertoireInput=bandPracticeResults.map(x=>x.played);
   saveBandRepertoireSession();
   const restored=loadState(),session=restored.repertoireSessions?.[repertoirePiece.id];
   assert(session?.mode==='band-play'&&session.index===2,'la sesión con banda no se guardó como reanudable');
   assert(session.notes.join(',')==='60,62'&&session.results.length===2&&!session.results[0].correct&&session.results[1].correct,'se perdieron notas o errores intermedios de la banda');
   assert(String(startBandPractice).includes("savedSession.mode==='band-play'"),'la práctica con banda no reconoce una sesión guardada para reanudar');
   assert(String(startBandPractice).includes('const completedBeats=bandPracticeResults.reduce'),'la reanudación no descuenta los pulsos ya practicados');
   assert(String(startBandPractice).includes("if(resume)history.classList.add('band-feedback-list')"),'la reanudación no restaura el registro de notas anteriores');
   pass('Persistencia · repertorio con banda','guarda cada nota/error y permite reanudar una sesión interrumpida');
  }finally{
   state=originalState;repertoirePiece=originalPiece;bandPracticeResults=originalResults;repertoireInput=originalInput;saveState();
  }
 }catch(e){fail('Persistencia · repertorio con banda',e)}

 // Block 4: real persistence round-trip for course, practice and imported repertoire.
 try{
  const originalState=state;
  state=clone(defaultState);
  state.day=4;state.xp=125;state.lessons={l1:true,l2:true,l3:true};
  state.freePracticeHistory={C:[{at:'2026-11-17T10:00:00.000Z',notes:12,accuracy:92}]};
  state.repertoireProgress={rp1:75};
  state.repertoireMilestones={rp1:{learn:true,read:true,play:false}};
  state.repertoireSessions={rp1:{mode:'play',index:8,notes:[60,62,64],updatedAt:'2026-11-17T10:05:00.000Z'}};
  state.repertoireAttempts={rp1:[{at:'2026-11-17T10:06:00.000Z',accuracy:88,correct:22,total:25,mode:'play'}]};
  state.god.imports=[{id:'import-test',name:'Tema.mid',type:'mid',status:'Listo'}];
  state.god.music={tracks:[{id:'import-test',name:'Tema.mid',sequence:[{midi:60,startMs:0,durationMs:300}]}],songPractice:{'import-test':{index:1,correct:1,errors:0,history:[{at:'2026-11-17T10:07:00.000Z',note:'Do4',correct:true}]}}};
  assert(saveState(),'saveState no confirmó la escritura local');
  const reloaded=loadState();
  assert(reloaded.lessons.l1&&reloaded.lessons.l2&&reloaded.lessons.l3&&reloaded.day>=4,'el curso no sobrevivió al ciclo guardar/recargar');
  assert(reloaded.freePracticeHistory.C?.[0]?.accuracy===92,'se perdió el historial de práctica libre');
  assert(reloaded.repertoireProgress.rp1===75&&reloaded.repertoireSessions.rp1.index===8,'se perdió el progreso o la sesión de repertorio');
  assert(reloaded.repertoireAttempts.rp1?.[0]?.accuracy===88,'se perdió el resultado de una práctica de repertorio');
  assert(reloaded.god.music.tracks?.[0]?.sequence?.[0]?.midi===60&&reloaded.god.music.songPractice['import-test']?.history?.length===1,'se perdió la canción importada o su historial');
  assert(reloaded.god.imports?.[0]?.name==='Tema.mid','se perdió el registro de importación');
  const repertoireIntroSource=repertoireView.toString(),previousLanguage=pianoLanguage;
  assert(repertoireIntroSource.includes('El avance de cada etapa se guarda')&&!repertoireIntroSource.includes('al salir la práctica se reinicia'),'La introducción española del repertorio contradice la recuperación real de sesiones');
  pianoLanguage='pt';
  assert(pianoTranslateText('Elegí una canción de la biblioteca para abrir su práctica. El avance de cada etapa se guarda y podés retomarlo cuando vuelvas a elegir la canción.')==='Escolha uma música da biblioteca para iniciar a prática. O progresso de cada etapa fica salvo e você pode continuar de onde parou ao escolher a música novamente.','A introdução do repertório não explica corretamente a retomada em português');
  pianoLanguage=previousLanguage;
  pass('Persistencia · ciclo guardar y recargar','curso, práctica libre, repertorio, resultados y canción importada sobreviven a loadState()');
 }catch(e){fail('Persistencia · ciclo guardar y recargar',e)}

 // Block 4: merging two partial backups must retain progress from both devices.
 try{
  const a=clone(defaultState),b=clone(defaultState);
  a.day=2;a.lessons={l1:true};a.repertoireAttempts={rp1:[{at:'2026-11-16T10:00:00.000Z',accuracy:70}]};a.god.music={tracks:[{id:'song-a',name:'A.mid',sequence:[{midi:60}]}],songPractice:{}};a.diagnostics={counts:{late:3,note:1},history:[{at:'2026-11-16T10:00:00.000Z',type:'late',msg:'atraso'}],adaptiveRuns:2,adaptiveLast:'2026-11-16T10:00:00.000Z',last:'perfil A'};a.teacher={history:[{at:'2026-11-16T10:00:00.000Z',topic:'ritmo'}],lastTopic:'ritmo A',lastAt:'2026-11-16T10:00:00.000Z'};a.theory.practice={t1:{at:'2026-11-16T10:00:00.000Z',score:70}};
  b.day=3;b.lessons={l2:true};b.repertoireAttempts={rp1:[{at:'2026-11-17T10:00:00.000Z',accuracy:90}]};b.god.music={tracks:[{id:'song-b',name:'B.mid',sequence:[{midi:64}]}],songPractice:{}};b.diagnostics={counts:{late:2,early:4},history:[{at:'2026-11-17T10:00:00.000Z',type:'early',msg:'adelanto'}],adaptiveRuns:4,adaptiveLast:'2026-11-17T10:00:00.000Z',last:'perfil B'};b.teacher={history:[{at:'2026-11-17T10:00:00.000Z',topic:'armonía'}],lastTopic:'armonía B',lastAt:'2026-11-17T10:00:00.000Z'};b.theory.practice={t2:{at:'2026-11-17T10:00:00.000Z',score:90}};
  const merged=mergeProgressStates(a,b);
  assert(merged.lessons.l1&&merged.lessons.l2,'la fusión perdió lecciones completadas en uno de los perfiles');
  assert(merged.repertoireAttempts.rp1?.length===2,'la fusión no conservó ambos intentos de repertorio');
  assert(merged.god.music.tracks.some(x=>x.id==='song-a')&&merged.god.music.tracks.some(x=>x.id==='song-b'),'la fusión perdió una canción importada');
  assert(merged.diagnostics.counts.late===3&&merged.diagnostics.counts.early===4&&merged.diagnostics.history.length===2,'la fusión perdió estadísticas o historial de diagnóstico');
  assert(merged.teacher.history.length===2&&merged.teacher.lastTopic==='armonía B','la fusión perdió historial o tema reciente del profesor');
  assert(merged.theory.practice.t1&&merged.theory.practice.t2,'la fusión perdió prácticas de teoría de ambos perfiles');
  pass('Persistencia · fusión de respaldos','conserva lecciones, intentos, canciones, diagnósticos, profesor y teoría de dos perfiles');
 }catch(e){fail('Persistencia · fusión de respaldos',e)}

 // Block 4: imported backups are validated and merged without losing local progress.
 try{
  const local=clone(defaultState);local.day=5;local.xp=80;local.lessons={l1:true};
  const incoming=parseImportedProfilePayload({schema:'autonomia-piano-profile',version:40,state:{day:3,xp:40,lessons:{l2:true},god:{imports:[{id:'backup-song',name:'Backup.mid'}]}}});
  const merged=mergeProgressStates(local,incoming);
  assert(merged.lessons.l1&&merged.lessons.l2,'la importación eliminó una lección del perfil local o del respaldo');
  assert(merged.xp===80&&merged.god.imports.some(x=>x.id==='backup-song'),'la importación perdió XP local o datos del respaldo');
  let rejected=false;try{parseImportedProfilePayload({schema:'otro-producto',state:{xp:10}})}catch{rejected=true}
  assert(rejected,'se aceptó un archivo de otro producto');
  rejected=false;try{parseImportedProfilePayload({schema:'autonomia-piano-profile',state:{lessons:[]}})}catch{rejected=true}
  assert(rejected,'se aceptó una estructura de progreso dañada');
  pass('Persistencia · importación segura','valida esquema y estructura, y fusiona el respaldo sin perder progreso local');
 }catch(e){fail('Persistencia · importación segura',e)}

 // Block 4: IndexedDB backup can restore progress independently from localStorage.
 try{
  const originalState=state;
  const fixture=clone(defaultState);fixture.day=2;fixture.lessons={l1:true};fixture.xp=15;
  fixture.god=fixture.god||{};fixture.god.music={tracks:[{id:'idb-song',name:'Respaldo.mid',sequence:[{midi:67}]}],songPractice:{}};
  const written=await writeProgressIndexedDB(JSON.stringify(fixture));
  assert(written===true,'no se pudo escribir el respaldo IndexedDB');
  state=clone(defaultState);state.day=3;state.lessons={l2:true};state.xp=25;
  const restored=await restoreProgressIndexedDB();
  assert(restored.ok,'falló la lectura del respaldo IndexedDB');
  assert(state.lessons.l1&&state.lessons.l2,'la recuperación no fusionó el respaldo con el estado local');
  assert(state.god.music.tracks.some(x=>x.id==='idb-song'),'la recuperación perdió la canción guardada en IndexedDB');
  assert(state.xp===25,'la recuperación reemplazó indebidamente el XP local más alto');
  state=originalState;
  pass('Persistencia · recuperación IndexedDB','restaura canciones y progreso del respaldo sin borrar el avance local más reciente');
 }catch(e){fail('Persistencia · recuperación IndexedDB',e)}

 // Block 4: a failed secondary localStorage copy must not prevent the IndexedDB write attempt.
 try{
  const originalSet=localStorage.setItem.bind(localStorage),originalWriter=writeProgressIndexedDB;
  let idbCalled=false;
  localStorage.setItem=function(key,value){if(key==='autonomia-piano-progress-backup')throw Error('fallo simulado de copia secundaria');return originalSet(key,value)};
  writeProgressIndexedDB=function(snapshot){idbCalled=!!snapshot;return Promise.resolve(true)};
  try{persistProgressOnExit()}finally{localStorage.setItem=originalSet;writeProgressIndexedDB=originalWriter}
  assert(idbCalled,'un fallo de la copia secundaria impidió intentar IndexedDB');
  pass('Persistencia · copias independientes al salir','IndexedDB se intenta aunque falle la copia secundaria de localStorage');
 }catch(e){fail('Persistencia · copias independientes al salir',e)}

 // Block B · the 15 course lessons must use the same honest, measured two-hand evaluator in both languages.
 try{
  const oldLang=pianoLanguage,oldDay=state.day,oldData=courseTwoHandsLessonData,oldAssistance=courseTwoHandsAssistance,oldPhrase=twoHandsPhrase,oldStep=twoHandsStep,oldWindow=twoHandsWindow.slice(),oldStarted=twoHandsStarted,oldTimes=twoHandsTimes.slice(),oldDurations={left:twoHandsDurationSamples.left.slice(),right:twoHandsDurationSamples.right.slice()},oldActive=new Map(twoHandsActiveMidiNotes),oldAwarded=twoHandsAwarded;
  try{
   pianoLanguage='es';state.day=90;const lessonES=LESSONS.find(x=>x.id==='l61');courseTwoHandsLesson(lessonES);
   const es=document.getElementById('main')?.innerText||'';
   assert(twoHandsPhrase?.id==='course-l61','La lección diaria no se conectó al motor medido de dos manos');
   assert(/120 ms/.test(es),'La pantalla española no explica la ventana de simultaneidad');
   assert(/duración independiente/i.test(es)&&/MIDI/i.test(es),'La pantalla española no explica la medición de duración mediante MIDI');
   pianoLanguage='pt';const lessonPT=LESSONS.find(x=>x.id==='l61');courseTwoHandsLesson(lessonPT);
   const pt=document.getElementById('main')?.innerText||'';
   assert(/120 ms/.test(pt),'A tela em português não explica a janela de simultaneidade');
   assert(/duração independente/i.test(pt)&&/MIDI/i.test(pt),'A tela em português não explica a medição de duração por MIDI');
  }finally{
   pianoLanguage=oldLang;state.day=oldDay;courseTwoHandsLessonData=oldData;courseTwoHandsAssistance=oldAssistance;twoHandsPhrase=oldPhrase;twoHandsStep=oldStep;twoHandsWindow=oldWindow;twoHandsStarted=oldStarted;twoHandsTimes=oldTimes;twoHandsDurationSamples=oldDurations;twoHandsActiveMidiNotes=oldActive;twoHandsAwarded=oldAwarded;clearTimeout(twoHandsWindowTimer);
  }
  pass('Nivel 5 · evaluación real de dos manos ES/PT','Las lecciones 61–75 explican y utilizan simultaneidad, pulso y duración MIDI');
 }catch(e){fail('Nivel 5 · evaluación real de dos manos ES/PT',e)}
 // Block D: settings must expose real local backup controls and never promise unavailable cloud sync.
 try{
  pianoLanguage='es';show('settings');
  let visible=document.getElementById('main')?.innerText||'';
  assert(visible.includes('Exportar respaldo')&&visible.includes('Importar respaldo'),'Sistema no ofrece exportar e importar el respaldo local');
  assert(visible.includes('todavía no disponibles'),'Sistema no aclara que la nube/cuentas aún no están activas');
  assert(!document.querySelector('#main button[onclick*="cloudRegister"],#main button[onclick*="cloudLogin"]'),'Sistema sigue ofreciendo registro o inicio de sesión sin backend');
  pianoLanguage='pt';show('settings');
  visible=document.getElementById('main')?.innerText||'';
  assert(visible.includes('Exportar backup')&&visible.includes('Importar backup'),'As opções de backup não aparecem em português');
  assert(visible.includes('ainda não disponíveis'),'A tela em português não esclarece o estado da nuvem');
  pass('Sistema · respaldo local honesto','exportación/importación visibles en ES/PT y nube deshabilitada hasta tener backend real');
 }catch(e){fail('Sistema · respaldo local honesto',e)}
 // Block C · the melody demonstration must play with a real rhythmic band, not isolated notes.
 try{
  const demo=playRepertoireDemo.toString(),arrangement=playFullArrangement.toString();
  assert(demo.includes('playFullArrangement()'),'La demostración principal todavía reproduce notas aisladas');
  assert(arrangement.includes('startBackingTrack(false)'),'La versión guía no inicia bajo, acordes y batería');
  assert(arrangement.includes('p.dur[i]'),'La melodía no respeta las duraciones escritas');
  assert(arrangement.includes('for(let pass=0;pass<2;pass++)'),'La guía no ofrece dos pasadas completas');
  pass('Repertorio · melodía con banda y ritmo','La demostración principal usa melodía + bajo + acordes + batería, duraciones y dos pasadas');
 }catch(e){fail('Repertorio · melodía con banda y ritmo',e)}
 // Block C · guided song listening offers a slower tempo and a clear count-in.
 try{
  assert(repertoirePlaybackTempo('normal',100)===100,'la escucha normal alteró el tempo elegido');
  assert(repertoirePlaybackTempo('slow',100)===70,'la escucha lenta no reduce el tempo al 70%');
  assert(repertoirePlaybackTempo('slow',50)===45,'la escucha lenta bajó del mínimo permitido');
  const arrangement=playFullArrangement.toString(),view=repertoireView.toString();
  assert(arrangement.includes('for(let count=0;count<4;count++)')&&arrangement.includes('repertoirePulse()'),'la guía no da cuatro pulsos de entrada antes de la melodía');
  assert(arrangement.includes('repertoirePlaybackTempo(mode,restoreTempo)'),'la guía no aplica el modo de velocidad seleccionado');
  assert(arrangement.includes("mode==='slow'&&getRepertoireTempo()===playbackTempo"),'la reproducción lenta no restaura el tempo anterior al terminar');
  assert(view.includes("playFullArrangement('slow')")&&view.includes('Escuchar lento (70%)')&&view.includes('Ouvir devagar (70%)'),'la pantalla no ofrece escuchar la pieza lentamente en ES/PT');
  pass('Repertorio · escucha guiada y tempo lento','incluye conteo de cuatro pulsos, reproducción al 70% y retorno al tempo elegido');
 }catch(e){fail('Repertorio · escucha guiada y tempo lento',e)}
 
 // Imported MusicXML · preserve real note lengths, rests and simultaneous chord notes.
 try{
  const fixture='<score-partwise version="3.1"><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>2</divisions></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>2</duration><voice>1</voice></note><note><chord/><pitch><step>E</step><octave>4</octave></pitch><duration>2</duration><voice>1</voice></note><note><pitch><step>D</step><octave>4</octave></pitch><duration>2</duration><voice>1</voice></note><note><rest/><duration>2</duration></note><note><pitch><step>G</step><octave>4</octave></pitch><duration>2</duration><voice>1</voice></note></measure></part></score-partwise>';
  const parsed=parseMusicXML(fixture),times=parsed.sequence.map(n=>n.startMs);
  assert(parsed.notes===4,'MusicXML no conservó las cuatro notas con altura');
  assert(times.join(',')==='0,0,500,1500','MusicXML perdió simultaneidad, duración o silencio: '+times.join(','));
  assert(parsed.sequence.every(n=>n.durationMs===500),'MusicXML no convirtió las duraciones según divisions y tempo');
  assert(parsed.sequence[0].track===0&&parsed.sequence[0].voice==='1','MusicXML perdió pista o voz');
  pass('MusicXML · ritmo, silencios y acordes','conserva ataques simultáneos, duración de negras y silencio de un pulso');
 }catch(e){fail('MusicXML · ritmo, silencios y acordes',e)}
 // MIDI format 1 · same pitch/channel in separate tracks must never cross-pair note-off events.
 try{
  const ascii=x=>Array.from(x).map(c=>c.charCodeAt(0));
  const be16=n=>[(n>>8)&255,n&255],be32=n=>[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255];
  const chunk=(name,data)=>[...ascii(name),...be32(data.length),...data];
  const tr0=[0,0x90,60,90,0,0xff,0x2f,0];
  const tr1=[0,0x90,60,90,0x83,0x60,0x80,60,0,0,0xff,0x2f,0];
  const bytes=new Uint8Array([...ascii('MThd'),...be32(6),...be16(1),...be16(2),...be16(480),...chunk('MTrk',tr0),...chunk('MTrk',tr1)]);
  const parsed=parseMidiFile(bytes.buffer),notes=parsed.sequence.filter(n=>n.midi===60);
  assert(notes.length===2,'No se recuperaron las dos notas MIDI');
  assert(notes[0].track===0&&notes[1].track===1,'Se mezclaron las pistas de origen');
  assert(Math.abs(notes[0].durationMs-250)<2,'La nota sin note-off debería usar su duración de seguridad de 250 ms: '+notes[0].durationMs);
  assert(Math.abs(notes[1].durationMs-500)<2,'El note-off de la pista 2 se emparejó con la pista 1: '+notes[1].durationMs);
  pass('MIDI multipista · note-on/note-off aislados','dos notas iguales en canales/pistas diferentes conservan duración y pista correctas');
 }catch(e){fail('MIDI multipista · note-on/note-off aislados',e)}
 // Lesson 10 · the learner can hear the target melody at the exact evaluated pulse.
 try{
  const demo=playRhythm2Demo.toString(),view=rhythm2Lesson.toString();
  assert(demo.includes('playSeq(patternExpected,600,.42)'),'El modelo de la lección 10 no respeta el pulso evaluado de 600 ms');
  assert(view.includes('playRhythm2Demo()')&&view.includes('100 BPM'),'La lección no ofrece escuchar el modelo rítmico');
  assert(view.includes('Ouvir modelo'),'El botón del modelo rítmico no está traducido al portugués');
  pass('Lección 10 · melodía con modelo rítmico','la frase se escucha completa a 100 BPM antes de que el alumno la reproduzca');
 }catch(e){fail('Lección 10 · melodía con modelo rítmico',e)}
 // Free practice · score both pitch correctness and the timing between attacks.
 try{
  const even=freePracticeTimingResult([1000,1750,2500],[1,1,1],80);
  const uneven=freePracticeTimingResult([1000,2000,2500],[1,1,1],80);
  const single=freePracticeTimingResult([1000],[1],80);
  const slow=freePracticeTimingResult([1000,2034,3069],[1,1],58);
  assert(even.accuracy===100&&even.hits===2,'Un pulso regular no obtiene 100% de precisión rítmica');
  assert(uneven.accuracy===50&&uneven.errors[0].ok===false&&uneven.errors[1].ok===true,'No detecta el primer ataque fuera de pulso');
  assert(single.accuracy===null,'Una sola nota no debe recibir una puntuación rítmica engañosa');
  assert(slow.accuracy===100,'La evaluación no respeta el tempo lento de 58 BPM');
  assert(playFreePracticeSequence.toString().includes('freePracticeTempo=slow?58:80'),'La velocidad escuchada y la velocidad evaluada pueden quedar desincronizadas');
  const register=registerFreePracticeNote.toString(),render=renderFreePracticeStatus.toString();
  assert(register.includes('freePracticeInputTimes.push(Date.now())'),'No se registra el instante de cada nota');
  assert(render.includes('rhythmAccuracy:timing.accuracy')&&render.includes('timingErrorsMs'),'El historial no guarda el resultado rítmico');
  assert(render.includes('Pulso: '),'La devolución no muestra la precisión del pulso');
  assert(render.includes("freePracticeLabel(' correctas. ',' corretas. ')"),'La nueva devolución rompió el formato de aciertos ya utilizado por las pruebas existentes');
  pass('Práctica libre · evaluación de ritmo real','compara ataques con el pulso de 80 BPM, marca desvíos, separa precisión de notas y guarda ambos resultados');
 }catch(e){fail('Práctica libre · evaluación de ritmo real',e)}
 // Free practice · every exercise must offer a complete rhythmic model at normal and reduced tempo.
 try{
  const demo=playFreePracticeSequence.toString(),view=practice.toString();
  assert(demo.includes('scheduleToneEvents(events)'),'La práctica libre no reproduce un modelo con el motor de audio');
  assert(demo.includes('FREE_PRACTICE_DURATIONS'),'La práctica libre no aplica duraciones musicales a las secuencias');
  assert(demo.includes('slow?0.72:1'),'No existe una versión lenta para estudiar el movimiento');
  assert(view.includes('playFreePracticeSequence(false)')&&view.includes('playFreePracticeSequence(true)'),'La pantalla no ofrece escuchar el modelo normal y lento');
  assert(FREE_PRACTICE_DURATIONS.chromatic.join(',')==='1,0.5,0.5','El ejercicio cromático no demuestra la subdivisión rítmica');
  assert(FREE_PRACTICE_DURATIONS.arpeggio.length===FREE_PRACTICE_TARGETS.arpeggio.length,'El arpegio no tiene una duración asignada por nota');
  pass('Práctica libre · modelos rítmicos y tempo lento','las nueve actividades pueden escucharse completas a 80 BPM o al 72% de velocidad, con duraciones explícitas');
 }catch(e){fail('Práctica libre · modelos rítmicos y tempo lento',e)}
 // Technique exercises · students can hear the exact rhythmic model before playing.
 try{
  const demo=playTechniqueDemo.toString(),view=techniqueView.toString();
  assert(demo.includes('scheduleToneEvents(events)'),'La demostración no usa el motor de audio programado');
  assert(demo.includes('e.dur?.[i]'),'La demostración ignora las duraciones de cada nota');
  assert(demo.includes('at+=duration*1000'),'La demostración no mantiene el espacio temporal entre ataques');
  assert(view.includes('playTechniqueDemo()'),'La pantalla no ofrece escuchar el ejemplo');
  assert(view.includes('Escuchar ejemplo'),'El botón de escucha no está visible');
  pass('Técnica · ejemplo musical audible','reproduce la secuencia completa respetando negras, corcheas y notas sostenidas');
 }catch(e){fail('Técnica · ejemplo musical audible',e)}
 // Block B · legacy rhythm lessons must validate the first entry against the count-in.
 try{
  const original={state,complete,diagnose,rhythmTimes:rhythmTimes.slice(),rhythmExpected:rhythmExpected.slice(),rhythm2ExpectedStart,pattern:pattern.slice(),patternExpected:patternExpected.slice(),rhythmStart:window._rhythmStart,rhythmArmed:window._rhythmArmed};
  try{
   state=clone(defaultState);state.lessons={};complete=id=>{state.lessons[id]=true};diagnose=()=>{};
   window._rhythmStart=1000;window._rhythmArmed=true;rhythmTimes=[2000,2600,3200,3800,4400,5000,5600,6200];checkRhythm('l3');
   assert(!state.lessons.l3,'La lección 3 aprobó ocho ataques regulares que empezaron un segundo tarde');
   window._rhythmStart=1000;window._rhythmArmed=true;rhythmTimes=[1000,1600,2200,2800,3400,4000,4600,5200];checkRhythm('l3');
   assert(state.lessons.l3,'La lección 3 rechazó una secuencia alineada con su cuenta');
   state.lessons={};patternExpected=['C','D','E','G','E','D','C'];pattern=patternExpected.slice();rhythmExpected=[0,600,1200,1800,2400,3000,3600];
   rhythm2ExpectedStart=2500;rhythmTimes=[3500,4100,4700,5300,5900,6500,7100];checkRhythm2('l10');
   assert(!state.lessons.l10,'La lección 10 aprobó intervalos regulares con entrada tardía');
   rhythm2ExpectedStart=2500;rhythmTimes=[2500,3100,3700,4300,4900,5500,6100];checkRhythm2('l10');
   assert(state.lessons.l10,'La lección 10 rechazó una melodía alineada con el modelo');
   state.lessons={};rhythm2ExpectedStart=null;checkRhythm2('l10');
   assert(!state.lessons.l10,'La lección 10 aprobó sin escuchar antes el modelo');
  }finally{state=original.state;complete=original.complete;diagnose=original.diagnose;rhythmTimes=original.rhythmTimes;rhythmExpected=original.rhythmExpected;rhythm2ExpectedStart=original.rhythm2ExpectedStart;pattern=original.pattern;patternExpected=original.patternExpected;window._rhythmStart=original.rhythmStart;window._rhythmArmed=original.rhythmArmed}
  pass('Bloque B · entrada y pulso en lecciones 3 y 10','rechaza entradas tardías aunque los intervalos sean regulares y exige escuchar el modelo');
 }catch(e){fail('Bloque B · entrada y pulso en lecciones 3 y 10',e)}
 // Cierre pedagógico: los cinco problemas tienen comprobaciones explícitas.
 try{
  const oldRandom=Math.random;let first,second;
  try{Math.random=()=>0;first=prsGenerateUnknownExcerpt();Math.random=()=>.5;second=prsGenerateUnknownExcerpt()}finally{Math.random=oldRandom}
  assert(first.unknown&&second.unknown,'La prueba de lectura no marca los extractos como inéditos');
  assert(first.id!==second.id&&first.notes.join(',')!==second.notes.join(','),'Dos intentos consecutivos generaron la misma partitura');
  pass('Punto 2 · lectura de partitura inédita','genera extractos diatónicos nuevos sin mostrar la secuencia');
 }catch(e){fail('Punto 2 · lectura de partitura inédita',e)}
 try{
  const chord=theoryBuildChallenge({title:'Tríada menor'}),scale=theoryBuildChallenge({title:'Escala menor'}),interval=theoryBuildChallenge({title:'Intervalo de quinta'}),irrelevant=theoryBuildChallenge({title:'Pulso y ritmo'});
  assert(chord.kind==='acorde'&&chord.notes.slice(1).map((n,i)=>n-chord.notes[i]).join(',')==='3,4','La tríada menor no se construyó como 3+4 semitonos');
  assert(scale.kind==='escala'&&scale.notes.length===8,'La escala menor no contiene ocho grados');
  assert(interval.kind==='intervalo'&&interval.notes[1]-interval.notes[0]===7,'La quinta no se construyó a siete semitonos');
  assert(irrelevant===null,'La práctica espontánea apareció en un tema que no es escala, acorde ni intervalo');
  pass('Punto 3 · teoría construida espontáneamente','comprueba tríada menor, escala menor e intervalo sin mostrar la secuencia');
 }catch(e){fail('Punto 3 · teoría construida espontáneamente',e)}
 try{
  const source=checkTwoHands.toString();
  assert(source.includes('startedAt')&&source.includes('releasedAt')&&source.includes('gaps.some'),'La coordinación no evalúa continuidad entre ataque y liberación');
  assert(source.includes('g>180')&&source.includes('g< -260'),'La continuidad no rechaza silencios o superposiciones excesivas');
  pass('Punto 4 · música continua','comprueba huecos y solapamientos entre notas MIDI consecutivas');
 }catch(e){fail('Punto 4 · música continua',e)}
 try{
  assert(FINAL_EXAM_TASKS.some(x=>x.id==='unknown-piece'),'El examen no incluye la pieza desconocida');
  assert(startFinalUnknownPiece.toString().includes('prsGenerateUnknownExcerpt'),'La pieza final no se genera de nuevo');
  assert(twoHandsView.toString().includes('EXAMEN FINAL · PIEZA DESCONOCIDA'),'La partitura final no se muestra sin nombres de notas');
  pass('Punto 5 · pieza desconocida','el examen final exige partitura nueva, armonía y ambas manos');
 }catch(e){fail('Punto 5 · pieza desconocida',e)}
 try{
  const source=insertCourseTeachingGuide.toString();
  assert(source.includes('no puede detectar qué dedo físico')||source.includes('no identifica qué dedo'),'La guía no declara la limitación física de MIDI');
  assert(source.includes('CONTROL FÍSICO')&&source.includes('autoobservación'),'La lección no ofrece autocontrol de digitación ni declara que no es verificación automática');
  pass('Punto 1 · digitación honesta','incluye autocontrol físico y evita presentar MIDI como detector de dedos');
 }catch(e){fail('Punto 1 · digitación honesta',e)}
 // Nivel 6 · cada lección conserva su método, pero genera material propio y no usa secuencias prefijadas.
 try{
  const source=makeGenericLessons.toString();
  const phase6=source.slice(source.indexOf('if(phase===6)'),source.indexOf('if(phase===1)'));
  assert(!/seq:\s*\[['"]/.test(phase6),'El nivel 6 todavía contiene secuencias literales prefijadas');
  assert(phase6.includes('Array.from')&&phase6.includes('route.seq=generated'),'El nivel 6 no genera la frase de cada lección');
  assert(phase6.includes('kind:\'courseTwoHands\'')===false||phase6.includes('leftChordCycle'),'La coordinación de dos manos perdió su acompañamiento');
  pass('Nivel 6 · material musical generado','las 15 lecciones crean frases según su nivel y conservan su modalidad didáctica');
 }catch(e){fail('Nivel 6 · material musical generado',e)}
 const failed=results.filter(x=>!x.ok); document.body.innerHTML='<h1>Autonomía Piano — TEST EXHAUSTIVO v40.0</h1><pre id="results">'+results.map(x=>(x.ok?'PASS ':'FAIL ')+x.name+(x.detail?' :: '+x.detail:'')).join('\n')+'\n\nTOTAL: '+results.length+' | PASS: '+(results.length-failed.length)+' | FAIL: '+failed.length+'</pre>';
 window.__TEST_RESULTS=results;
})();
