const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('console', msg => { if (msg.type() === 'error') pageErrors.push('console: ' + msg.text()); });
  try {
    await page.goto(process.env.APP_URL || 'http://127.0.0.1:10000/', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof window.selectLibraryPiece === 'function' || !!document.getElementById('bootError'), null, { timeout: 20000 });
    const bootFailure = await page.locator('#bootError').textContent().catch(() => '');
    assert.equal(!!bootFailure, false, 'La aplicación informó un error de inicio: ' + bootFailure + ' | ' + pageErrors.join(' | '));
    assert.match(await page.title(), /Autonomía Piano/i, 'La página principal no cargó');
    // Recorrido real de una persona principiante: empezar desde cero,
    // completar la primera lección tocando cuatro Do en octavas distintas
    // y comprobar que el avance queda guardado tras recargar.
    const beginnerContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const beginnerPage = await beginnerContext.newPage();
    const beginnerErrors = [];
    beginnerPage.on('pageerror', error => beginnerErrors.push(error.message));
    try {
      await beginnerPage.goto(process.env.APP_URL || 'http://127.0.0.1:10000/', { waitUntil: 'domcontentloaded' });
      await beginnerPage.waitForFunction(() => typeof window.selectLibraryPiece === 'function', null, { timeout: 20000 });
      await beginnerPage.getByRole('button', { name: /Empezar primera lección/i }).click();
      await beginnerPage.waitForSelector('#doCount');
      assert.equal(await beginnerPage.locator('#doCount').innerText(), '0', 'La primera lección no comenzó limpia');
      for (const [index, midi] of [48, 60, 72, 84].entries()) {
        await beginnerPage.locator('.keys .key[data-midi="' + midi + '"]').click();
        await beginnerPage.waitForFunction(count => state.day >= 2 || Number(document.getElementById('doCount')?.textContent || 0) >= count, index + 1, { timeout: 3000 });
      }
      await beginnerPage.waitForFunction(() => state.lessons?.l1 === true && state.day === 2, null, { timeout: 10000 });
      assert.match(await beginnerPage.locator('#main').innerText(), /Completaste Día 1: Encontrá todos los Do/i, 'No mostró el cierre pedagógico de la primera lección');
      assert.match(await beginnerPage.locator('#main').innerText(), /DÍA 2|Día 2/i, 'No ofreció la continuación al segundo día');
      await beginnerPage.reload({ waitUntil: 'domcontentloaded' });
      await beginnerPage.waitForFunction(() => typeof window.selectLibraryPiece === 'function', null, { timeout: 30000 });
      await beginnerPage.waitForFunction(() => window._progressRestoreComplete === true, null, { timeout: 10000 });
      const beginnerProgress = await beginnerPage.evaluate(() => {
        let stored = null, backup = null;
        try { stored = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
        try { backup = JSON.parse(localStorage.getItem('autonomia-piano-progress-backup') || 'null'); } catch (e) {}
        return {
          day: state.day, completed: !!state.lessons?.l1, xp: state.xp,
          localStorageCompleted: !!stored?.lessons?.l1, localStorageDay: stored?.day ?? null,
          backupCompleted: !!backup?.lessons?.l1, backupDay: backup?.day ?? null,
          key: KEY, bootError: document.getElementById('bootError')?.textContent || ''
        };
      });
      console.log('DEBUG: beginner progress after reload', JSON.stringify(beginnerProgress));
      assert.equal(beginnerProgress.day, 2, 'El curso no reanudó en el día siguiente tras recargar');
      assert.equal(beginnerProgress.completed, true, 'La primera lección se perdió tras recargar');
      assert.ok(beginnerProgress.xp >= 20, 'La primera lección no acreditó la experiencia esperada');
      assert.deepEqual(beginnerErrors, [], 'El recorrido principiante generó errores JavaScript: ' + beginnerErrors.join(' | '));
    } finally {
      await beginnerContext.close();
    }


    // Examen final: comprobar el bloqueo real, inicio desde la interfaz,
    // aprobación de una etapa tocando el teclado, persistencia y reanudación.
    const examContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const examPage = await examContext.newPage();
    const examErrors = [];
    examPage.on('pageerror', error => examErrors.push(error.message));
    try {
      await examPage.goto(process.env.APP_URL || 'http://127.0.0.1:10000/', { waitUntil: 'domcontentloaded' });
      await examPage.waitForFunction(() => typeof window.selectLibraryPiece === 'function', null, { timeout: 20000 });
      await examPage.evaluate(() => {
        state.day = 89;
        state.lessons = Object.fromEntries(LESSONS.map(lesson => [lesson.id, true]));
        state.god.finalExam = { running: false, completed: false, passed: {}, currentLessonId: null, startedAt: null, completedAt: null, updatedAt: '', attempts: 0 };
        saveState();
        show('finalExam');
      });
      assert.match(await examPage.locator('#main').innerText(), /Examen bloqueado/i, 'El examen no informa que sigue bloqueado antes del día 90');
      assert.equal(await examPage.locator('#main button[onclick="startFinalExam()"]').isDisabled(), true, 'El examen se puede iniciar antes de completar el día 90');
      await examPage.evaluate(() => { state.day = 90; saveState(); show('finalExam'); });
      await examPage.getByRole('button', { name: /Comenzar examen/i }).click();
      await examPage.waitForSelector('#orientationCourseTarget');
      assert.equal(await examPage.evaluate(() => state.god.finalExam.currentLessonId), 'l13', 'El examen no comenzó por orientación del teclado');
      for (const midi of [48, 53, 55, 60, 65, 67]) {
        await examPage.locator('.keys .key[data-midi="' + midi + '"]').click();
      }
      const transferTargets = await examPage.evaluate(() => orientationCourseExpected.slice(6));
      for (const midi of transferTargets) {
        await examPage.locator('.keys .key[data-midi="' + midi + '"]').click();
      }
      await examPage.waitForFunction(() => !!state.god.finalExam.passed.l13 && state.god.finalExam.currentLessonId === 'l14', null, { timeout: 10000 });
      assert.match(await examPage.locator('#main').innerText(), /1\/10|1 de 10/i, 'La pantalla no actualizó el resultado de la primera etapa');
      await examPage.reload({ waitUntil: 'domcontentloaded' });
      await examPage.waitForFunction(() => typeof window.selectLibraryPiece === 'function' && state.god?.finalExam?.passed?.l13, null, { timeout: 15000 });
      assert.equal(await examPage.evaluate(() => state.god.finalExam.running), true, 'El examen en curso se perdió tras recargar');
      assert.equal(await examPage.evaluate(() => state.god.finalExam.currentLessonId), 'l14', 'La etapa pendiente no se conservó tras recargar');
      await examPage.evaluate(() => show('finalExam'));
      await examPage.getByRole('button', { name: /Continuar examen/i }).click();
      await examPage.waitForSelector('#pulseCourseCount');
      assert.equal(await examPage.evaluate(() => currentLessonId), 'l14', 'El botón de reanudación no abrió la siguiente etapa');
      assert.deepEqual(examErrors, [], 'El recorrido del examen generó errores JavaScript: ' + examErrors.join(' | '));
    } finally {
      await examContext.close();
    }

    // En escritorio, el contenido principal debe quedar a la derecha del menú, sin superposición.
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => show('practice'));
    const desktopLayout = await page.evaluate(() => {
      const side = document.querySelector('aside')?.getBoundingClientRect();
      const main = document.querySelector('.main')?.getBoundingClientRect();
      return { sideRight: side?.right, mainLeft: main?.left, mainWidth: main?.width };
    });
    assert.ok(desktopLayout.mainLeft >= desktopLayout.sideRight - 1, 'El menú lateral tapa el contenido principal');
    assert.ok(desktopLayout.mainWidth > 600, 'El contenido principal quedó demasiado estrecho en escritorio');


    // Prueba real de móvil: el documento no debe desbordarse horizontalmente y el teclado debe seguir siendo accesible.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => { changePianoLanguage('es'); show('keyboard'); });
    const mobileLayout = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
      keyboard: !!document.querySelector('.keys .key'),
      keyboardPosition: getComputedStyle(document.querySelector('.keys.responsive-piano-keys')).position,
      keyboardHeight: Math.round(document.querySelector('.keys.responsive-piano-keys').getBoundingClientRect().height),
      nav: document.querySelectorAll('#nav button').length,
      main: !!document.querySelector('#main'),
      overflowers: [...document.querySelectorAll('body *')].map(el => ({tag:el.tagName,id:el.id,cls:typeof el.className==='string'?el.className:'',left:Math.round(el.getBoundingClientRect().left),right:Math.round(el.getBoundingClientRect().right),width:Math.round(el.getBoundingClientRect().width),scroll:el.scrollWidth,client:el.clientWidth})).filter(x=>x.right>document.documentElement.clientWidth+2||x.left < -2).sort((a,b)=>b.right-a.right).slice(0,20)
    }));
    assert.ok(mobileLayout.document <= mobileLayout.viewport + 1, 'La interfaz móvil genera desplazamiento horizontal global: '+JSON.stringify(mobileLayout));
    assert.ok(mobileLayout.keyboard, 'El teclado virtual no aparece en móvil');
    assert.equal(mobileLayout.keyboardPosition,'relative','El teclado sigue fijo y tapa la aplicación');
    assert.ok(mobileLayout.keyboardHeight<=105,'El teclado virtual sigue demasiado grande en móvil: '+mobileLayout.keyboardHeight+'px');
    assert.ok(mobileLayout.nav >= 10, 'El menú de navegación no conserva sus accesos en móvil');
    await page.evaluate(() => show('practice'));
    assert.ok(await page.locator('[data-free-exercise]').count() >= 8, 'La práctica libre no queda disponible en móvil');
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.evaluate(() => show('repertoire'));
    assert.ok(await page.locator('#main').isVisible(), 'El contenido principal no aparece en tablet');
    // Aislar las pruebas funcionales posteriores del viewport usado para la prueba de tablet.
    await page.setViewportSize({ width: 1440, height: 900 });

    // Emulación móvil real con pantalla táctil: navegación, toque de tecla y PWA offline.
    const touchContext = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const touchPage = await touchContext.newPage();
    const touchErrors = [];
    touchPage.on('pageerror', error => touchErrors.push(error.message));
    try {
      await touchPage.goto(process.env.APP_URL || 'http://127.0.0.1:10000/', { waitUntil: 'domcontentloaded' });
      await touchPage.waitForFunction(() => typeof window.selectLibraryPiece === 'function', null, { timeout: 20000 });
      await touchPage.locator('#nav button[data-view="practice"]').tap();
      assert.equal(await touchPage.locator('[data-free-exercise]').count(), 9, 'La navegación táctil no abre las nueve prácticas');
      await touchPage.locator('#nav button[data-view="keyboard"]').tap();
      await touchPage.locator('.keys .key[data-midi="60"]').tap();
      assert.match(await touchPage.locator('#lastNote').innerText(), /Do \(C4\)/, 'El toque táctil no ejecutó la nota en el teclado');
      assert.equal(await touchPage.locator('.keys .key[data-midi="48"] span').innerText(), 'C3', 'El teclado no identifica visualmente la octava de Do3');
      assert.equal(await touchPage.locator('.keys .key[data-midi="48"]').getAttribute('data-octave'), '3', 'El teclado no expone el número de octava de Do3');
      const touchWidth = await touchPage.evaluate(() => ({ viewport: document.documentElement.clientWidth, document: document.documentElement.scrollWidth }));
      assert.ok(touchWidth.document <= touchWidth.viewport + 1, 'El modo táctil móvil desborda el ancho de pantalla: ' + JSON.stringify(touchWidth));
      const pwa = await touchPage.evaluate(async () => {
        const manifest = await fetch('./manifest.webmanifest').then(response => response.json());
        const registration = await navigator.serviceWorker.register('./sw.js');
        await navigator.serviceWorker.ready;
        const cache = await caches.open('autonomia-piano-shell-v4');
        return { display: manifest.display, shortName: manifest.short_name, active: !!registration.active, cachedIndex: !!(await cache.match('./index.html')), cachedManifest: !!(await cache.match('./manifest.webmanifest')) };
      });
      assert.equal(pwa.display, 'standalone', 'El manifiesto no declara modo instalable');
      assert.equal(pwa.shortName, 'Autonomía Piano', 'El manifiesto no identifica la aplicación');
      assert.equal(pwa.active, true, 'El Service Worker no quedó activo');
      assert.equal(pwa.cachedIndex, true, 'La página principal no quedó en caché offline');
      assert.equal(pwa.cachedManifest, true, 'El manifiesto no quedó en caché offline');
      await touchContext.setOffline(true);
      await touchPage.reload({ waitUntil: 'domcontentloaded' });
      await touchPage.waitForFunction(() => typeof window.selectLibraryPiece === 'function', null, { timeout: 10000 });
      assert.match(await touchPage.title(), /Autonomía Piano/i, 'La aplicación no pudo abrirse sin conexión después de instalar el caché');

      // La app también debe poder guardar sin red y recuperar el respaldo IndexedDB
      // aunque se pierdan las dos copias de localStorage.
      await touchPage.evaluate(async () => {
        state.god = state.god || {};
        state.god.offlineSmokePersistence = 'offline-indexeddb-ok';
        if (!saveState()) throw new Error('No se pudo guardar el marcador offline en localStorage');
        await window._progressBackupPromise;
        localStorage.removeItem(KEY);
        localStorage.removeItem('autonomia-piano-progress-backup');
      });
      await touchPage.reload({ waitUntil: 'domcontentloaded' });
      await touchPage.waitForFunction(
        () => typeof window.selectLibraryPiece === 'function' && state.god?.offlineSmokePersistence === 'offline-indexeddb-ok',
        null,
        { timeout: 15000 }
      );
      assert.equal(
        await touchPage.evaluate(() => state.god.offlineSmokePersistence),
        'offline-indexeddb-ok',
        'El progreso guardado offline no se recuperó desde IndexedDB al faltar localStorage'
      );
      await touchContext.setOffline(false);
      assert.deepEqual(touchErrors, [], 'La emulación táctil generó errores JavaScript: ' + touchErrors.join(' | '));
    } finally {
      await touchContext.close();
    }

    // Recorrer la pieza didáctica y comprobar que la nota que suena queda identificada.
    await page.evaluate(() => {
      const piece = repertoireLibrary.find(item => item.id === 'rp10');
      if (!piece) throw new Error('No existe la pieza brasileña de prueba rp10');
      state.repertoireProgress=state.repertoireProgress||{};
      state.repertoireProgress.rp10=25; // Simula una pieza previamente iniciada: debe poder reanudarse aunque esté bloqueada para nuevos alumnos.
      selectLibraryPiece('rp10');
      startRepertoireLearn();
    });
    await page.waitForFunction(() => {
      const el = document.getElementById('repertoireCurrentNoteName');
      return el && /Do \(C\).*octava 4/.test(el.textContent);
    }, null, { timeout: 10000 });
    const visibleNote = await page.locator('#repertoireCurrentNoteName').innerText();
    assert.match(visibleNote, /Do \(C\).*octava 4/, 'No se muestra el nombre y la octava de la nota');
    const help = await page.locator('#repertoireCurrentNoteHelp').innerText();
    assert.match(help, /SONIDO ACTUAL|Señalamos/i, 'No se muestra la explicación de la nota actual');
    const targetKey = await page.locator('.keys.repertoireKeys .key[data-midi="60"]').evaluate(el => ({ outline: getComputedStyle(el).outlineWidth, background: getComputedStyle(el).backgroundColor }));
    assert.equal(targetKey.outline, '6px', 'La tecla objetivo no destaca lo suficiente');
    assert.match(targetKey.background, /rgba?\(253, 224, 71(?:, [0-9.]+)?\)/, 'La tecla objetivo no tiene el color de alto contraste');
    await page.locator('#repertoireTempo').evaluate(el => { el.value = '72'; el.dispatchEvent(new Event('input', { bubbles: true })); });
    assert.equal(await page.locator('#repertoireTempoLabel').innerText(), '72 BPM', 'El control de tempo no actualiza el valor visible');

    // Acortar la pieza solo en esta sesión de prueba para comprobar el cierre automático.
    await page.evaluate(() => {
      const piece = repertoireLibrary.find(item => item.id === 'rp10');
      piece.notes = [60, 62];
      piece.dur = [0.4, 0.4];
      selectLibraryPiece('rp10');
      setRepertoireTempo(140);
      playFullArrangement();
    });
    await page.waitForFunction(() => /frase 2 de 2/.test(document.getElementById('repertoireCurrentNoteHelp')?.textContent || ''), null, { timeout: 3000 });
    await page.waitForFunction(() => {
      const status = document.getElementById('backingTrackStatus');
      return status && /Terminó la canción/.test(status.textContent);
    }, null, { timeout: 5000 });
    const stopped = await page.evaluate(() => ({ backing: backingTrackTimer, guide: fullArrangementTimer }));
    assert.equal(stopped.backing, null, 'El acompañamiento siguió sonando al terminar la canción');
    assert.equal(stopped.guide, null, 'El temporizador de la melodía no se limpió al terminar');

    // La práctica de interpretación también debe registrar el error, avanzar y guardar el porcentaje sin exigir repetir infinitamente una nota.
    const normalRepertoireAudit = await page.evaluate(() => {
      const piece=repertoireLibrary.find(item=>item.id==='rp13');piece.notes=[60,62,64];piece.dur=[1,1,1];state.repertoireProgress=state.repertoireProgress||{};state.repertoireProgress.rp13=50;state.repertoireMilestones=state.repertoireMilestones||{};state.repertoireMilestones.rp13={learn:true,read:true};selectLibraryPiece('rp13');startRepertoire();
      pressKey(60,'midi');pressKey(64,'midi');pressKey(64,'midi');
      const saved=(state.repertoireAttempts?.rp13||[]).slice(-1)[0];
      return {input:repertoireInput.slice(),results:repertoirePlayResults.slice(),saved:saved?.accuracy,mode:state.repertoireSessions?.rp13?.mode,message:document.getElementById('repertoireMsg')?.textContent||''};
    });
    assert.equal(normalRepertoireAudit.input.length,3,'La práctica normal quedó bloqueada después de una nota incorrecta');
    assert.equal(normalRepertoireAudit.results.filter(x=>x.correct).length,2,'La práctica normal no distinguió los aciertos');
    assert.equal(normalRepertoireAudit.saved,67,'El porcentaje del intento no quedó guardado');
    assert.equal(normalRepertoireAudit.mode,'play-complete','La sesión finalizada quedó marcada como pendiente y se repite indefinidamente');
    assert.match(normalRepertoireAudit.message,/67%/,'No se mostró el porcentaje final de la práctica');

    await page.evaluate(() => {
      const piece = repertoireLibrary.find(item => item.id === 'rp10');
      piece.notes = [60, 62, 64];
      piece.dur = [0.1, 0.1, 0.1];
      selectLibraryPiece('rp10');
      setRepertoireTempo(100);
      startBandPractice();
      pressKey(60, 'midi');
    });
    assert.match(await page.locator('#repertoireCurrentNoteName').innerText(), /Re \(D\)/, 'La nota objetivo no avanzó después de tocar la nota correcta');
    await page.evaluate(() => pressKey(64, 'midi'));
    assert.match(await page.locator('#repertoireCount').innerText(), /1 \/ 3/, 'Un error no quedó registrado en el conteo de la práctica');
    assert.match(await page.locator('#repertoireMsg').innerText(), /registró el error/i, 'La aplicación no explicó la nota incorrecta');
    await page.evaluate(() => pressKey(64, 'midi'));
    await page.evaluate(() => { pressKey(60, 'midi'); pressKey(62, 'midi'); pressKey(64, 'midi'); });
    await page.waitForFunction(() => /Canción terminada|Música concluída/.test(document.getElementById('backingTrackStatus')?.textContent || ''));
    const practiceResult = await page.evaluate(() => ({ count: repertoireInput.length, backing: backingTrackTimer, correct: bandPracticeResults.filter(x => x.correct).length, results: bandPracticeResults.length, summary: document.getElementById('repertoirePlayedNotes')?.textContent || '' }));
    assert.equal(practiceResult.count, 6, 'La práctica con banda no registró las dos pasadas');
    assert.equal(practiceResult.results, 6, 'La práctica no guardó el detalle de cada nota en ambas pasadas');
    assert.equal(practiceResult.correct, 5, 'El resultado de aciertos no distingue la nota incorrecta');
    assert.match(practiceResult.summary, /esperaba/i, 'El resumen final no identifica la nota esperada en el error');
    assert.ok(await page.evaluate(() => (state.repertoireAttempts?.rp10||[]).some(x=>x.mode==='band-two-pass'&&x.correct===5)), 'El resultado de las dos pasadas no quedó guardado en el progreso');
    assert.equal(practiceResult.backing, null, 'El acompañamiento no se detuvo al completar la canción');

    // La banda también debe detenerse al completar exactamente dos pasadas, aunque el alumno no termine todas las notas.
    const bandAutoStopAudit = await page.evaluate(() => {
      const piece=repertoireLibrary.find(item=>item.id==='rp10');
      piece.notes=[60,62,64,65,67,69,71,72];piece.dur=Array(8).fill(1);
      state.repertoireProgress=state.repertoireProgress||{};state.repertoireProgress.rp10=25;
      state.repertoireSessions=state.repertoireSessions||{};delete state.repertoireSessions.rp10;
      selectLibraryPiece('rp10');setRepertoireTempo(100);
      repertoirePlayedHistory=[{name:'Re',oct:4,correct:false}];
      const history=document.getElementById('repertoirePlayedNotes');if(history)history.textContent='Re4 ✗';
      const oldSetTimeout=window.setTimeout;let finish=null,delay=null,fakeId=null;
      window.setTimeout=(fn,ms,...args)=>{if(ms===9600){delay=ms;fakeId=oldSetTimeout(()=>{},60000);clearTimeout(fakeId);finish=()=>fn(...args);return fakeId}return oldSetTimeout(fn,ms,...args)};
      try{startBandPractice()}finally{window.setTimeout=oldSetTimeout}
      const started=bandPracticeActive&&!!backingTrackTimer&&bandPracticeTimer===fakeId;
      const historyReset=!(document.getElementById('repertoirePlayedNotes')?.textContent||'').includes('Re4');
      if(finish)finish();
      return {delay,started,historyReset,stopped:!bandPracticeActive&&!repertoireStarted&&backingTrackTimer===null&&bandPracticeTimer===null,status:document.getElementById('backingTrackStatus')?.textContent||''};
    });
    assert.deepEqual({delay:bandAutoStopAudit.delay,started:bandAutoStopAudit.started,historyReset:bandAutoStopAudit.historyReset,stopped:bandAutoStopAudit.stopped},{delay:9600,started:true,historyReset:true,stopped:true},'La práctica con banda no completó dos pasadas, mezcló historial o dejó audio activo');
    assert.match(bandAutoStopAudit.status,/audio detenido/i,'El cierre de dos pasadas no informó que se detuvo el audio');

    await page.evaluate(() => {
      show('keyboard');
      if (!document.querySelector('.keys .key')) throw new Error('El mapa del teclado no renderizó teclas');
      show('practice');
      if (document.querySelectorAll('[data-free-exercise]').length < 8) throw new Error('La práctica libre no muestra una colección variada');
      changePianoLanguage('pt');
      show('keyboard');
    });
    const portugueseMap = await page.locator('#main').innerText();
    assert.match(portugueseMap, /Mapa do teclado/, 'El mapa del teclado no tradujo su título al portugués');
    assert.match(portugueseMap, /As sete notas musicais/, 'La guía de notas no se tradujo al portugués');
    await page.evaluate(() => pressKey(60));
    const portugueseLastNote = await page.locator('#lastNote').innerText();
    assert.match(portugueseLastNote, /Dó \(C4\)/, 'La devolución dinámica de notas sigue en español');
    await page.evaluate(() => show('practice'));
    const portuguesePractice = await page.locator('#main').innerText();
    assert.match(portuguesePractice, /Arpejo de Dó/, 'El repertorio de práctica libre no se tradujo al portugués');
    assert.match(portuguesePractice, /Mão esquerda/, 'El ejercicio de mano izquierda no se tradujo al portugués');

    const freePracticeAudit = await page.evaluate(() => {
      const results = FREE_PRACTICE.map(exercise => {
        setFreePracticeExercise(exercise.id);
        startFreePractice();
        const expected = freePracticeExpected.slice();
        pressKey(expected[0]);
        const recorded = freePracticeInput[0] === expected[0];
        resetFreePractice();
        return { id: exercise.id, targetCount: expected.length, recorded };
      });
      setFreePracticeExercise('technique');
      startFreePractice();
      [61, 62, 64, 65, 67].forEach(note => pressKey(note));
      return {
        results,
        score: document.getElementById('freePracticeResult')?.textContent || '',
        detail: document.getElementById('freePracticeProgress')?.textContent || ''
      };
    });
    assert.equal(freePracticeAudit.results.length, 9, 'La práctica libre no contiene nueve actividades');
    assert.deepEqual(freePracticeAudit.results.filter(x => !x.targetCount || !x.recorded), [], 'Hay una actividad sin secuencia evaluable');
    assert.match(freePracticeAudit.score, /4\/5 corretas/, 'La práctica libre no calcula correctamente los errores');
    assert.match(freePracticeAudit.detail, /esperado Dó4/i, 'La práctica libre no identifica la nota esperada en portugués');
    assert.ok(await page.evaluate(() => (state.freePracticeHistory?.technique||[]).length>0), 'La práctica libre no guardó el resultado');
    assert.match(await page.locator('#freePracticeSavedStatus').innerText(), /Intento guardado|Tentativa salva/i, 'La práctica libre no informó que guardó el intento');
    const freePracticeBeforeReload = await page.evaluate(() => {
      const rows = state.freePracticeHistory?.technique || [];
      return { count: rows.length, accuracy: rows[rows.length - 1]?.accuracy, at: rows[rows.length - 1]?.at };
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof window.setFreePracticeExercise === 'function', null, { timeout: 20000 });
    await page.evaluate(() => { show('practice'); setFreePracticeExercise('technique'); });
    const freePracticeAfterReload = await page.evaluate(() => {
      const rows = state.freePracticeHistory?.technique || [];
      return { count: rows.length, accuracy: rows[rows.length - 1]?.accuracy, at: rows[rows.length - 1]?.at, status: document.getElementById('freePracticeSavedStatus')?.textContent || '' };
    });
    assert.deepEqual(freePracticeAfterReload.count, freePracticeBeforeReload.count, 'La práctica libre perdió intentos al recargar la aplicación');
    assert.equal(freePracticeAfterReload.accuracy, freePracticeBeforeReload.accuracy, 'La práctica libre perdió el porcentaje del último intento al recargar');
    assert.equal(freePracticeAfterReload.at, freePracticeBeforeReload.at, 'La práctica libre no recuperó la fecha del último intento');
    assert.match(freePracticeAfterReload.status, /Último resultado guardado|Último resultado salvo/i, 'La práctica libre no mostró el último resultado recuperado');
    const portugueseNav = await page.locator('#nav').innerText();
    assert.doesNotMatch(portugueseNav, /Lecciones|Práctica|Mapa del teclado|Teoría musical|Lectura musical|Tocar con dos manos|Frases musicales|Entrenamiento auditivo|Acompañamiento|Mi progreso|Repaso inteligente|Sistema y ajustes/, 'El menú conserva etiquetas principales en español');

    // Las seis guías pedagógicas deben existir también en portugués, no desaparecer al cambiar el idioma.
    await page.evaluate(() => {
      window._testMode = false;
      changePianoLanguage('pt');
      show('course');
      [1,16,31,46,61,76].forEach(day => {
        document.querySelector('.courseTeachingGuide')?.remove();
        const lesson = LESSONS.find(item => item.day === day);
        insertCourseTeachingGuide(lesson);
        const guide = document.querySelector('.courseTeachingGuide');
        if (!guide) throw new Error('A guia pedagógica não apareceu no nível ' + Math.ceil(day/15));
        const content = guide.innerText;
        for (const required of ['O que você precisa compreender','Como resolver este exercício','Erro frequente:','Critério de aprovação:']) {
          if (!content.includes(required)) throw new Error('A guia em português está incompleta: ' + required);
        }
        if (/Qué tenés|Cómo resolver|Error frecuente|Criterio de aprobación/.test(content)) throw new Error('A guia em português contém texto em espanhol');
      });
      window._testMode = false;
    });

    // Auditoría ampliada: los textos dinámicos de las pantallas también deben quedar en portugués.
    await page.evaluate(() => { state.theory = state.theory || { completed: {}, xp: 0 }; state.theory.completed = Object.fromEntries(THEORY_LESSONS.map(item => [item.id, true])); });
    await page.evaluate(() => show('course'));
    const portugueseCourse = await page.locator('#main').innerText();
    assert.match(portugueseCourse, /Curso de 90 dias/, 'El título del curso no se tradujo al portugués');
    assert.match(portugueseCourse, /Encontre todos os Dós/, 'El título de la primera lección no se tradujo');
    assert.match(portugueseCourse, /pronto para treinar|concluído/, 'El estado de las lecciones no se tradujo');

    await page.evaluate(() => show('reading'));
    const portugueseReading = await page.locator('#main').innerText();
    assert.match(portugueseReading, /Leitura musical/, 'La lectura musical no se tradujo');
    assert.match(portugueseReading, /Apagar a última/, 'El botón para borrar una nota no se tradujo');
    assert.doesNotMatch(portugueseReading, /Leé las|Tocá las|Esperando tu lectura|Esperando ejecución/, 'La lectura musical conserva instrucciones en español');

    await page.evaluate(() => show('repertoire'));
    const portugueseRepertoire = await page.locator('#main').innerText();
    assert.match(portugueseRepertoire, /Repertório progressivo/, 'El repertorio no se tradujo');
    assert.match(portugueseRepertoire, /Escolha uma música da biblioteca/, 'La instrucción inicial del repertorio no se tradujo');

    await page.evaluate(() => show('settings'));
    const portugueseSettings = await page.locator('#main').innerText();
    assert.match(portugueseSettings, /Seu progresso fica salvo neste dispositivo/, 'El respaldo local no se explicó en portugués');
    assert.match(portugueseSettings, /Exportar backup/, 'La exportación de respaldo no aparece en portugués');
    assert.match(portugueseSettings, /Importar backup/, 'La importación de respaldo no aparece en portugués');
    assert.match(portugueseSettings, /ainda não disponíveis/, 'La pantalla no aclara que la nube no está activa');
    assert.doesNotMatch(portugueseSettings, /Criar conta|Iniciar sessão|Sincronizar agora/, 'Se ofrecen acciones cloud sin backend activo');
    assert.match(portugueseSettings, /Executar autodiagnóstico completo/, 'El botón de autodiagnóstico no se tradujo');
    assert.doesNotMatch(portugueseSettings, /Tu progreso|No necesitás registrarte|Crear cuenta|Iniciar sesión/, 'Los ajustes conservan textos en español');

    // Revisar todas las pantallas del menú buscando instrucciones frecuentes que no deben quedar en español.
    const auditedViews = ['home','course','practice','repertoire','keyboard','theory','reading','rhythmReading','twoHands','phrases','technique','ear','earAdvanced','accompaniment','midiStudio','progress','spaced','teacher','resources','settings','finalExam'];
    const spanishUiPattern = /\b(?:Tocá|Encontrá|Elegí|Practicá|Escuchá|Leé|Completá|Podés|Volvé|Mirá|Buscá|Aprendé|Entrená|Repasá|Lecciones|Práctica|Teoría musical|Mi progreso|Tu progreso|Sistema y ajustes|No necesitás|Empezá|creás|querés|Conectá|usá|Ingresá|sincronizás|vos|Empecemos)\b|Día \d|ningún dato sale|No reemplaza la práctica/i;
    for (const view of auditedViews) {
      await page.evaluate(viewName => show(viewName), view);
      const visibleText = await page.locator('#main').innerText();
      assert.doesNotMatch(visibleText, spanishUiPattern, 'La pantalla "' + view + '" conserva instrucciones o etiquetas en español');
    }

    // Auditoría automática de las 90 lecciones: cada ID debe abrir su ejercicio real.
    const lessonAudit = await page.evaluate(() => {
      state.day = 90; // Solo en el navegador de pruebas: permite abrir todos los días sin alterar datos reales.
      const ids = LESSONS.map(item => item.id);
      const unique = new Set(ids);
      const results = [];
      for (const lesson of LESSONS) {
        openLesson(lesson.id);
        const main = document.getElementById('main');
        const html = main?.innerHTML || '';
        const text = main?.innerText || '';
        const spanishPattern = /\b(?:Encontrá|Tocá|Completá|Escuchá|Memorizá|Recordá|Podés|Aprobás|Día \d+|Se evalúa|No alcanza|Volvé|Mirá|Ocultá|Técnica de hoy|sin detenerte|con pulso parejo)\b/i;
        const spanishMatch = text.match(spanishPattern)?.[0] || '';
        const spanishLeak = !!spanishMatch;
        const guide = main?.querySelector('.courseTeachingGuide');
        const guideText = guide?.innerText || '';
        const guideValid = !!guide && ['O que você precisa compreender','Como resolver este exercício','Erro frequente:','Critério de aprovação:'].every(label => guideText.includes(label));
        const guideSpanishLeak = /Qué tenés|Cómo resolver|Error frecuente|Criterio de aprobación/.test(guideText);
        const specificGuidance = {l1:'grupos de duas teclas pretas',l2:'Dedilhado inicial',l3:'Conte 1–2–3–4',l4:'divida a frase em partes pequenas',l5:'escute as três notas até o fim',l6:'um conjunto de notas que soam juntas',l7:'região grave',l8:'Mãos separadas',l9:'Memória em blocos curtos',l10:'Ritmo e melodia',l11:'Primeira troca',l12:'memória imediata'};
        const guideSpecific = !specificGuidance[lesson.id] || guideText.toLowerCase().includes(specificGuidance[lesson.id].toLowerCase());
        results.push({ id: lesson.id, kind: lesson.kind, engineMapped: typeof window[exerciseFunctionName(lesson.kind)] === 'function', rendered: !!main && html.length > 100, unimplemented: text.includes('Ejercicio no implementado'), interactive: !!main?.querySelector('button, .keys, input, [data-free-exercise]'), spanishLeak, spanishMatch, guideValid, guideSpanishLeak, guideSpecific, excerpt: spanishLeak ? text.slice(0, 240) : '' });
      }
      return { count: ids.length, unique: unique.size, results };
    });
    assert.equal(lessonAudit.count, 90, 'El catálogo no contiene exactamente 90 lecciones');
    assert.equal(lessonAudit.unique, 90, 'Hay IDs de lección duplicados');
    assert.equal(lessonAudit.results.length, 90, 'No se recorrieron las 90 lecciones');
    assert.deepEqual(lessonAudit.results.filter(x => !x.rendered || x.unimplemented || !x.interactive), [], 'Hay lecciones que no renderizan un ejercicio funcional: ' + JSON.stringify(lessonAudit.results.filter(x => !x.rendered || x.unimplemented || !x.interactive)));
    assert.deepEqual(lessonAudit.results.filter(x => !x.engineMapped), [], 'Hay motores de ejercicios sin mapear: ' + JSON.stringify(lessonAudit.results.filter(x => !x.engineMapped)));

    // Los días 13–15 deben tener motores propios y acreditar la habilidad que anuncian.
    const beginnerSkillsAudit = await page.evaluate(() => {
      const original=clone(state),oldDay=state.day;
      state.day=90;state.lessons={};
      const kinds=['orientationCourse','pulseCourse','echoCourse'];
      const mapped=kinds.map(kind=>typeof window[exerciseFunctionName(kind)]==='function');
      openLesson('l13');
      const orientationRendered=!!document.getElementById('orientationCourseTarget');
      orientationCourseExpected.slice(0,6).forEach(note=>registerOrientationCourseNote(note));orientationCourseExpected.slice(6).forEach(note=>registerOrientationCourseNote(note));
      const orientationPassed=!!state.lessons.l13;
      state.lessons={};openLesson('l14');
      const pulseRendered=!!document.getElementById('pulseCourseCount');
      const pulsePrompt=document.getElementById('main')?.innerText||'';
      const pulseStructureValid=pulseCourseBeatSlots.length===8 && /ocho pulsos, ocho ataques|oito pulsações, oito ataques/i.test(pulsePrompt) && /ocho pulsos de preparación|oito batidas de preparação/i.test(pulsePrompt);
      pulseCourseStartedAt=1000;pulseCourseTimes=pulseCourseBeatSlots.slice(0,7).map(i=>1000+i*600);pulseCourseArmed=true;checkPulseCourse();
      const pulseRejectsSeven=!state.lessons.l14;
      pulseCourseTimes=pulseCourseBeatSlots.map(i=>1000+i*600);pulseCourseArmed=true;checkPulseCourse();
      const pulsePassed=!!state.lessons.l14;
      state.lessons={};openLesson('l15');
      const echoRendered=!!document.getElementById('echoCourseInput');
      echoCourseContour='up';echoCourseExpected=[60,62,64,67];checkEchoCourseContour('up');echoCourseInput=[60,62,64,67];checkEchoCourse();
      const echoPassed=!!state.lessons.l15;
      state=original;state.day=oldDay;saveState();
      return {mapped,orientationRendered,orientationPassed,pulseRendered,pulseStructureValid,pulseRejectsSeven,pulsePassed,echoRendered,echoPassed};
    });
    assert.deepEqual(beginnerSkillsAudit.mapped,[true,true,true],'Faltan motores específicos para los días 13–15');
    assert.deepEqual({orientationRendered:beginnerSkillsAudit.orientationRendered,orientationPassed:beginnerSkillsAudit.orientationPassed,pulseRendered:beginnerSkillsAudit.pulseRendered,pulseStructureValid:beginnerSkillsAudit.pulseStructureValid,pulseRejectsSeven:beginnerSkillsAudit.pulseRejectsSeven,pulsePassed:beginnerSkillsAudit.pulsePassed,echoRendered:beginnerSkillsAudit.echoRendered,echoPassed:beginnerSkillsAudit.echoPassed},{orientationRendered:true,orientationPassed:true,pulseRendered:true,pulseStructureValid:true,pulseRejectsSeven:true,pulsePassed:true,echoRendered:true,echoPassed:true},'Una de las actividades de orientación, pulso u oído no se renderiza o no evalúa su habilidad');

    // Las lecciones 61–75 deben usar el motor real de simultaneidad, pulso y duración MIDI.
    const courseTwoHandsAudit = await page.evaluate(() => {
      const original=clone(state),oldDay=state.day;
      state.day=90;state.skills=Object.fromEntries(MOTOR11_SKILLS.map(key=>[key,10]));
      openLesson('l61');
      const rendered=twoHandsPhrase?.id==='course-l61'&&!!document.getElementById('twoHandsCount');
      const requiresMIDI=/120 ms/.test(document.getElementById('main')?.innerText||'')&&/note-on\/note-off|press|solt/i.test(document.getElementById('main')?.innerText||'');
      startTwoHands();
      const p=twoHandsPhrase,beatMs=60000/(p.tempo||72);
      p.events.forEach((event,i)=>{
        const previous=i>0?p.events[i-1]:null,leftNeeded=!previous||previous.left.join(',')!==event.left.join(',');
        const targets=(leftNeeded?event.left:[]).concat(event.right);
        const at=1000+i*beatMs;
        targets.forEach(note=>registerTwoHandsNote(note,at,'midi'));
        targets.forEach(note=>{
          const hand=leftNeeded&&event.left.includes(note)?'left':'right';
          registerTwoHandsMidiOff(note,twoHandsExpectedHoldMs(p,hand,i),at+twoHandsExpectedHoldMs(p,hand,i));
        });
      });
      const timingSamples=twoHandsTimes.length===p.events.length;
      const leftSamples=twoHandsDurationSamples.left.length,rightSamples=twoHandsDurationSamples.right.length;
      checkTwoHands();
      const completed=!!state.lessons.l61;
      state=original;state.day=oldDay;saveState();
      return {rendered,requiresMIDI,timingSamples,leftSamples,rightSamples,completed};
    });
    assert.deepEqual(courseTwoHandsAudit,{rendered:true,requiresMIDI:true,timingSamples:true,leftSamples:3,rightSamples:6,completed:true},'La lección de dos manos no utiliza o no acredita el motor de simultaneidad y duración');

    // La retirada de ayudas en coordinación debe cambiar realmente el contenido visible.
    const progressiveHelpAudit = await page.evaluate(() => {
      const original=clone(state),oldDay=state.day,oldCourseLesson=courseTwoHandsLessonData,oldCourseHelp=courseTwoHandsAssistance,oldPhrase=twoHandsPhrase;
      state.day=90;
      const setFloor=value=>{state.skills=Object.fromEntries(MOTOR11_SKILLS.map(key=>[key,value]));};
      setFloor(10);openLesson('l61');
      const guide=document.getElementById('courseTwoHandsGuide');
      const guideMode=guide?.dataset.supportMode,guideHidden=guide?.classList.contains('hidden'),guideText=guide?.innerText||'';
      setFloor(45);openLesson('l61');
      const reduced=document.getElementById('courseTwoHandsGuide');
      const reducedMode=reduced?.dataset.supportMode,reducedMarks=(reduced?.innerText.match(/\?/g)||[]).length;
      setFloor(60);openLesson('l61');
      const memory=document.getElementById('courseTwoHandsGuide');
      const memoryMode=memory?.dataset.supportMode,memoryMarks=(memory?.innerText.match(/\?/g)||[]).length;
      setFloor(80);openLesson('l61');
      const autonomous=document.getElementById('courseTwoHandsGuide');
      const autonomousMode=autonomous?.dataset.supportMode,autonomousHidden=autonomous?.classList.contains('hidden');
      state=original;state.day=oldDay;courseTwoHandsLessonData=oldCourseLesson;courseTwoHandsAssistance=oldCourseHelp;twoHandsPhrase=oldPhrase;saveState();
      return {guideMode,guideHidden,guideHasDetails:/Izquierda:|Esquerda:/i.test(guideText)&&/Derecha:|Direita:/i.test(guideText),reducedMode,reducedMarks,memoryMode,memoryMarks,autonomousMode,autonomousHidden};
    });
    assert.deepEqual(progressiveHelpAudit,{guideMode:'guide',guideHidden:false,guideHasDetails:true,reducedMode:'reduced',reducedMarks:3,memoryMode:'memory',memoryMarks:8,autonomousMode:'autonomous',autonomousHidden:true},'La guía de coordinación no reduce las pistas gradualmente según la competencia más débil');
    const courseCriteriaAudit = await page.evaluate(() => {
      const original=clone(state),oldDay=state.day,oldLang=pianoLanguage,oldLesson=courseTwoHandsLessonData,oldHelp=courseTwoHandsAssistance,oldPhrase=twoHandsPhrase,oldCurrent=currentLessonId;
      state.day=90;
      pianoLanguage='es';openLesson('l61');
      const es=document.getElementById('main')?.innerText||'';
      pianoLanguage='pt';openLesson('l61');
      const pt=document.getElementById('main')?.innerText||'';
      const esCriteriaValid=/Criterio de aprobación/i.test(es)&&/120 ms/i.test(es)&&/duración independiente/i.test(es)&&/MIDI/i.test(es);
      const ptCriteriaValid=/Critério de aprovação/i.test(pt)&&/120 ms/i.test(pt)&&/duração independente/i.test(pt)&&/MIDI/i.test(pt);
      state=original;state.day=oldDay;pianoLanguage=oldLang;courseTwoHandsLessonData=oldLesson;courseTwoHandsAssistance=oldHelp;twoHandsPhrase=oldPhrase;currentLessonId=oldCurrent;saveState();
      return {esCriteriaValid,ptCriteriaValid};
    });
    assert.deepEqual(courseCriteriaAudit,{esCriteriaValid:true,ptCriteriaValid:true},'Las lecciones de dos manos no declaran su criterio real de aprobación en ES/PT');


    assert.deepEqual(lessonAudit.results.filter(x => x.spanishLeak), [], 'Hay instrucciones en español al recorrer lecciones en portugués: ' + JSON.stringify(lessonAudit.results.filter(x => x.spanishLeak)));
    assert.deepEqual(lessonAudit.results.filter(x => !x.guideValid || x.guideSpanishLeak), [], 'Hay guías pedagógicas ausentes o incompletas en portugués: ' + JSON.stringify(lessonAudit.results.filter(x => !x.guideValid || x.guideSpanishLeak)));
    assert.deepEqual(lessonAudit.results.filter(x => Number(x.id.slice(1)) <= 12 && !x.guideSpecific), [], 'Las primeras doce lecciones no tienen orientación específica para su ejercicio: ' + JSON.stringify(lessonAudit.results.filter(x => Number(x.id.slice(1)) <= 12 && !x.guideSpecific)));

    await page.evaluate(() => changePianoLanguage('es'));

    // Evaluar que el nuevo nivel 3 enseña teoría y no acredita una respuesta incorrecta.
    const theoryCourseAudit = await page.evaluate(() => {
      state.day = 90;
      openLesson('l31');
      const rendered = document.getElementById('theoryCourseFeedback') && !!document.querySelector('.keys .key');
      answerTheoryCourse(1);
      const wrongRejected = !state.lessons.l31;
      theoryCourseLesson(LESSONS.find(item => item.id === 'l31'));
      answerTheoryCourse(THEORY_COURSE[0].a);
      const theoryOnlyNotComplete = !state.lessons.l31;
      const guidedPractice = theoryCoursePracticeExpected.slice();
      guidedPractice.forEach(note => registerTheoryCoursePracticeNote(note));
      checkTheoryCoursePractice();
      const guidedNotComplete = !state.lessons.l31 && theoryCourseStage === 'transfer';
      THEORY_COURSE_TRANSFER[0].forEach(note => registerTheoryCoursePracticeNote(note));
      checkTheoryCoursePractice();
      const transferNotComplete = !state.lessons.l31 && theoryCourseStage === 'build';
      const build = window._theoryBuildChallenge;
      if (!build?.notes?.length) throw new Error('No se generó la construcción espontánea de teoría');
      build.notes.forEach(note => registerTheoryCoursePracticeNote(note));
      checkTheoryCoursePractice();
      return { rendered, wrongRejected, theoryOnlyNotComplete, guidedNotComplete, transferNotComplete, correctAccepted: !!state.lessons.l31, topics: THEORY_COURSE.length, practiceTopics: THEORY_COURSE_PRACTICE.length, transferTopics: THEORY_COURSE_TRANSFER.length };
    });
    assert.equal(theoryCourseAudit.rendered, true, 'El nivel 3 no muestra teoría y teclado');
    assert.equal(theoryCourseAudit.wrongRejected, true, 'Una respuesta incorrecta aprobó teoría musical');
    assert.equal(theoryCourseAudit.theoryOnlyNotComplete, true, 'Una respuesta teórica completó la lección sin práctica de teclado');
    assert.equal(theoryCourseAudit.guidedNotComplete, true, 'La aplicación guiada completó la lección sin transferencia');
    assert.equal(theoryCourseAudit.transferNotComplete, true, 'La transferencia completó la lección sin construcción independiente');
    assert.equal(theoryCourseAudit.correctAccepted, true, 'La construcción independiente correcta no completó la lección');
    assert.equal(theoryCourseAudit.topics, 15, 'El nivel 3 no contiene 15 conceptos');
    assert.equal(theoryCourseAudit.practiceTopics, 15, 'El nivel 3 no contiene 15 prácticas de teclado');
    assert.equal(theoryCourseAudit.transferTopics, 15, 'El nivel 3 no contiene 15 transferencias');

    // La lectura musical exige comprender la regla, nombrar el pentagrama y tocar la frase.
    const staffCourseAudit = await page.evaluate(() => {
      openLesson('l16');
      const rendered = !!document.getElementById('courseStaffTheoryFeedback') && !!document.querySelector('.staff') && !!document.querySelector('.keys .key');
      checkCourseStaff();
      const theoryGate = courseStaffStage === 'name';
      answerCourseStaffTheory(0);
      const wrongRejected = !state.lessons.l16;
      answerCourseStaffTheory(1);
      const guidedPhrase = courseStaffExpected.slice();
      guidedPhrase.forEach(note => nameCourseStaff(note));
      checkCourseStaff();
      const readingStageReached = courseStaffStage === 'play';
      guidedPhrase.map(note => READING_MIDI[note]).forEach(note => registerCourseStaffNote(note));
      checkCourseStaff();
      const transferRequired = courseStaffStage === 'transferName' && !state.lessons.l16;
      const transferPhrase = courseStaffExpected.slice();
      transferPhrase.forEach(note => nameCourseStaff(note));
      checkCourseStaff();
      transferPhrase.map(note => READING_MIDI[note]).forEach(note => registerCourseStaffNote(note));
      checkCourseStaff();
      return { rendered, theoryGate, wrongRejected, readingStageReached, transferRequired, completed: !!state.lessons.l16, topics: STAFF_THEORY.length };
    });
    assert.equal(staffCourseAudit.rendered, true, 'El nivel 2 no muestra teoría, pentagrama y teclado');
    assert.equal(staffCourseAudit.theoryGate, true, 'La lectura se habilitó sin teoría');
    assert.equal(staffCourseAudit.wrongRejected, true, 'Una respuesta incorrecta aprobó la teoría de lectura');
    assert.equal(staffCourseAudit.readingStageReached, true, 'No se habilitó la lectura tras responder teoría');
    assert.equal(staffCourseAudit.transferRequired, true, 'La lectura se aprobó sin una partitura nueva de transferencia');
    assert.equal(staffCourseAudit.completed, true, 'La lectura y ejecución de la frase nueva no completaron la lección');
    assert.equal(staffCourseAudit.topics, 15, 'El nivel 2 no contiene 15 conceptos');


    // La armonía exige primero comprender el concepto y luego formar la progresión real.
    const chordCourseAudit = await page.evaluate(() => {
      openLesson('l46');
      checkGenericChords('l46');
      const theoryGate = !state.lessons.l46;
      answerChordTheory(0);
      [[60,64,67],[67,71,62],[69,60,64],[65,69,60]].forEach(chord => chord.forEach(note => registerChordNote(note)));
      const sequence = chordSequence.slice();
      checkGenericChords('l46');
      const buildStarted = !!window._chordBuildActive;
      const buildTarget = window._chordBuildTarget;
      const buildNotes = {
        C:[60,64,67], G:[67,71,74], Am:[69,72,76], F:[65,69,72],
        D:[62,66,69], Em:[64,67,71], E:[64,68,71]
      };
      (buildNotes[buildTarget] || []).forEach(note => registerChordNote(note));
      checkGenericChords('l46');
      return { theoryGate, sequence, buildStarted, buildTarget, completed: !!state.lessons.l46, topics: CHORD_THEORY.length };
    });
    assert.equal(chordCourseAudit.theoryGate, true, 'La práctica de armonía se aprobó sin responder teoría');
    assert.deepEqual(chordCourseAudit.sequence, ['C','G','Am','F'], 'La detección de acordes no reconoció la progresión');
    assert.equal(chordCourseAudit.buildStarted, true, 'La progresión correcta no habilitó la construcción independiente');
    assert.ok(chordCourseAudit.buildTarget, 'No se seleccionó un acorde para la construcción independiente');
    assert.equal(chordCourseAudit.completed, true, 'La construcción independiente correcta no completó la lección');
    assert.equal(chordCourseAudit.topics, 15, 'El nivel 4 não contiene 15 conceptos');



    // La autonomía solo se acredita con el desafío de memoria sin ayudas.
    await page.evaluate(() => {
      state.day = 90;
      openLesson('l12');
    });
    const autonomyBefore = await page.evaluate(() => ({ ready: autoChallengeReady, hidden: document.getElementById('autoHelp')?.classList.contains('hidden') || false }));
    assert.equal(autonomyBefore.ready, false, 'El desafío de autonomía se habilitó antes de retirar la ayuda');
    await page.evaluate(() => startAutoChallenge()); // Inicia la escucha guiada y el temporizador real.
    await page.evaluate(() => hideAutoHelp()); // Intento de saltarse los tres segundos.
    assert.equal(await page.evaluate(() => autoChallengeReady), false, 'Se permitió omitir el tiempo mínimo de observación');
    await page.waitForFunction(() => autoChallengeReady === true, null, { timeout: 5000 });
    const autonomyFailure = await page.evaluate(() => {
      autoInput = ['C'];
      checkPattern('l12', patternExpected, 'autonomy');
      return { inputLength: autoInput.length, completed: !!state.lessons.l12 };
    });
    assert.equal(autonomyFailure.inputLength, 0, 'Un intento incorrecto no reinició la respuesta');
    assert.equal(autonomyFailure.completed, false, 'Una respuesta incompleta acreditó autonomía');

    // Coordinar ambas manos o tocar una frase guiada no debe inflar memoria/autonomía.
    const falseAutonomyCredits = await page.evaluate(() => {
      const before = { autonomy: state.skills.autonomy, memory: state.skills.memory };
      twoHandsPhrase = TWO_HANDS_PHRASES[0];
      twoHandsStep = twoHandsPhrase.events.length;
      twoHandsAwarded = false;
      checkTwoHands();
      const afterTwoHands = { autonomy: state.skills.autonomy, memory: state.skills.memory };
      phrase = MUSICAL_PHRASES[0];
      phraseStep = phrase.events.length;
      phraseTimes = phrase.events.map((_, i) => i * (60000 / phrase.tempo));
      phraseAwarded = false;
      checkPhrase();
      return { before, afterTwoHands, afterPhrase: { autonomy: state.skills.autonomy, memory: state.skills.memory } };
    });
    assert.deepEqual(falseAutonomyCredits.afterTwoHands, falseAutonomyCredits.before, 'La coordinación de dos manos otorgó autonomía/memoria sin evaluarlas');
    assert.deepEqual(falseAutonomyCredits.afterPhrase, falseAutonomyCredits.before, 'La frase guiada otorgó autonomía/memoria sin evaluarlas');

    // El Motor 11 nunca debe ocultar ayudas por un promedio alto si una competencia sigue baja.
    const autonomyGateAudit = await page.evaluate(() => {
      const original = { ...state.skills };
      Object.keys(state.skills).forEach(key => { state.skills[key] = 100; });
      state.skills.autonomy = 0;
      const weakAutonomy = autonomyMode();
      state.skills.autonomy = 100;
      state.skills.rhythm = 40;
      const weakRhythm = autonomyMode();
      Object.keys(state.skills).forEach(key => { state.skills[key] = 80; });
      const balanced = autonomyMode();
      state.skills = { orientation:100, reading:100, rhythm:100, right:100, left:100, chords:100, memory:100, autonomy:100, extra:100 };
      const missingSkill = { score: autonomyScore(), floor: autonomyFloorScore() };
      state.skills = original;
      return { weakAutonomy, weakRhythm, balanced, missingSkill };
    });
    assert.equal(autonomyGateAudit.weakAutonomy, 'guide', 'El promedio permitió retirar ayudas con autonomía sin demostrar');
    assert.equal(autonomyGateAudit.weakRhythm, 'reduced', 'Una competencia rítmica débil no limitó la ayuda');
    assert.equal(autonomyGateAudit.balanced, 'autonomous', 'El modo autónomo no se habilitó con todas las competencias altas');
    assert.deepEqual(autonomyGateAudit.missingSkill, { score: 89, floor: 0 }, 'El cálculo no mantuvo las nueve competencias fijas e ignoró claves ajenas');

    // El oído avanzado exige diez respuestas por categoría, 80% de precisión y no admite duplicados.
    const earEngineAudit = await page.evaluate(() => {
      const original = clone(state);
      state.skills.ear = 10;
      state.earAdvanced = { correct: 0, total: 0, byType: {}, seenStimuli: [] };
      let duplicateAccepted = null;
      for (let i = 0; i < 5; i++) {
        const q = { type: 'quality', playNotes: [60+i, 64+i, 67+i], _answered: false, xp: 1 };
        recordEarAdvancedResult(q, i < 4);
        if (i === 0) duplicateAccepted = recordEarAdvancedResult(q, true);
      }
      const beforeThreshold = { ear: state.skills.ear, total: state.earAdvanced.total, correct: state.earAdvanced.correct };
      for (let i = 5; i < 10; i++) {
        const q = { type: 'quality', playNotes: [60+i, 64+i, 67+i], _answered: false, xp: 1 };
        recordEarAdvancedResult(q, i < 9);
      }
      const result = { ear: state.skills.ear, total: state.earAdvanced.total, correct: state.earAdvanced.correct, duplicateAccepted, beforeThreshold };
      state = original;
      saveState();
      return result;
    });
    assert.equal(earEngineAudit.beforeThreshold.ear, 10, 'El oído acreditó competencia antes de diez intentos');
    assert.equal(earEngineAudit.ear, 15, 'El oído no acreditó el umbral de 8/10 por categoría');
    assert.equal(earEngineAudit.total, 10, 'El oído contó dos veces una pregunta o perdió intentos');
    assert.equal(earEngineAudit.correct, 8, 'El oído no registró correctamente los 8 aciertos');
    assert.equal(earEngineAudit.duplicateAccepted, false, 'Se pudo acreditar dos veces una misma pregunta');
    // La reproducción de una frase sin ayuda acredita memoria auditiva; autonomía exige aprobar el examen integral.
    const autonomyTransferAudit = await page.evaluate(() => {
      const original = clone(state);
      state.day = 76;
      state.lessons = { ...(state.lessons || {}) };
      state.lessons.l76 = false;
      state.skills.autonomy = 12;
      state.skills.memory = 20;
      courseAutoLesson(LESSONS.find(x => x.id === 'l76'));
      courseAutoArmed = true;
      courseAutoPlayed = courseAutoExpected.slice();
      checkCourseAuto();
      const first = { autonomy: state.skills.autonomy, memory: state.skills.memory, completed: !!state.lessons.l76 };
      courseAutoLesson(LESSONS.find(x => x.id === 'l76'));
      courseAutoArmed = true;
      courseAutoPlayed = courseAutoExpected.slice();
      checkCourseAuto();
      const repeated = { autonomy: state.skills.autonomy, memory: state.skills.memory };
      state = original;
      saveState();
      return { first, repeated };
    });
    assert.deepEqual(autonomyTransferAudit.first, { autonomy: 12, memory: 22, completed: true }, 'La memoria auditiva no se acreditó de forma independiente');
    assert.deepEqual(autonomyTransferAudit.repeated, { autonomy: 12, memory: 22 }, 'Repetir una lección ya aprobada infló las competencias');

    // La coordinación de dos manos debe adaptar la visibilidad de la guía y acreditar ambas manos, no solo acordes y derecha.
    const twoHandsMotorAudit = await page.evaluate(() => {
      const original = clone(state);
      const lesson = LESSONS.find(x => x.id === 'l61');
      Object.keys(state.skills).forEach(key => { state.skills[key] = 0; });
      courseTwoHandsLesson(lesson);
      const guideForBeginner = !document.getElementById('courseTwoHandsGuide')?.classList.contains('hidden');
      Object.keys(state.skills).forEach(key => { state.skills[key] = 80; });
      courseTwoHandsLesson(lesson);
      const guideForAdvanced = document.getElementById('courseTwoHandsGuide')?.classList.contains('hidden') || false;
      state.lessons.l61 = true;
      state.skills.left = 10; state.skills.right = 10; state.skills.chords = 10;
      state.skills.memory = 7; state.skills.autonomy = 8;
      courseTwoHandsLessonData = lesson;
      courseTwoHandsEvents = [{}]; courseTwoHandsStep = 1;
      checkCourseTwoHands();
      const scored = { left: state.skills.left, right: state.skills.right, chords: state.skills.chords, memory: state.skills.memory, autonomy: state.skills.autonomy };
      checkCourseTwoHands();
      const repeated = { left: state.skills.left, right: state.skills.right, chords: state.skills.chords };
      state = original;
      saveState();
      return { guideForBeginner, guideForAdvanced, scored, repeated };
    });
    assert.equal(twoHandsMotorAudit.guideForBeginner, true, 'El principiante no ve la referencia de coordinación');
    assert.equal(twoHandsMotorAudit.guideForAdvanced, true, 'El motor no retira la guía al alumno competente');
    assert.deepEqual(twoHandsMotorAudit.scored, { left: 11, right: 11, chords: 10, memory: 7, autonomy: 8 }, 'La coordinación acreditó notas de ambas manos sin atribuir acordes simultáneos no medidos');
    assert.deepEqual(twoHandsMotorAudit.repeated, { left: 11, right: 11, chords: 10 }, 'Repetir la misma lección infló las competencias de dos manos');

    // La memoria se acredita por rondas evaluadas, con umbral de precisión y bloqueo de doble contabilización.
    const memorySkillAudit = await page.evaluate(() => {
      const original = clone(state);
      const originalScored = memoryAttemptScored;
      state.skills.memory = 10;
      state.god = {};
      const rounds = [true, true, false];
      rounds.forEach(ok => { memoryAttemptScored = false; recordMemoryEvidence(ok); });
      const afterPassingBatch = { memory: state.skills.memory, attempts: state.god.memoryAssessment.attempts, correct: state.god.memoryAssessment.correct, batches: state.god.memoryAssessment.batches };
      const duplicateAccepted = recordMemoryEvidence(true);
      [false, false, false].forEach(ok => { memoryAttemptScored = false; recordMemoryEvidence(ok); });
      const afterFailingBatch = state.skills.memory;
      state = original;
      memoryAttemptScored = originalScored;
      saveState();
      return { afterPassingBatch, duplicateAccepted, afterFailingBatch };
    });
    assert.deepEqual(memorySkillAudit.afterPassingBatch, { memory: 12, attempts: 3, correct: 2, batches: 1 }, 'La memoria no acreditó una ronda de 2/3 respuestas correctas');
    assert.equal(memorySkillAudit.duplicateAccepted, false, 'Una misma ronda de memoria se pudo contabilizar dos veces');
    assert.equal(memorySkillAudit.afterFailingBatch, 12, 'La memoria aumentó después de una ronda insuficiente');

    // El modo de ayuda debe mostrar pistas progresivamente menores, no el mismo comportamiento para memoria y autonomía.
    const adaptiveGuidanceAudit = await page.evaluate(() => {
      const original = clone(state);
      const lesson = { seq: ['C','D','E','F','G'] };
      state.skills = { orientation:0, reading:0, rhythm:0, right:0, left:0, chords:0, ear:0, memory:0, autonomy:0 };
      const guide = autonomyHelpForLesson(lesson);
      Object.keys(state.skills).forEach(key => { state.skills[key] = 40; });
      const reduced = autonomyHelpForLesson(lesson);
      Object.keys(state.skills).forEach(key => { state.skills[key] = 60; });
      const memory = autonomyHelpForLesson(lesson);
      Object.keys(state.skills).forEach(key => { state.skills[key] = 80; });
      const autonomous = autonomyHelpForLesson(lesson);
      const result = { guide: guide.text, reduced: reduced.text, memory: memory.text, autonomous: autonomous.text, autonomousHidden: !autonomous.show };
      state = original;
      saveState();
      return result;
    });
    assert.deepEqual(adaptiveGuidanceAudit, { guide: 'C · D · E · F · G', reduced: 'C · ? · E · ? · G', memory: 'C · ? · ? · ? · G', autonomous: 'C · ? · ? · ? · ?', autonomousHidden: true }, 'Los cuatro niveles de ayuda no reducen progresivamente las pistas');

    // La pantalla de una lección general debe usar la pista del Motor 11 y registrar solo la solicitud de ayuda.
    const genericGuidanceUiAudit = await page.evaluate(() => {
      const original = clone(state);
      state.skills = { orientation:60, reading:60, rhythm:60, right:60, left:60, chords:60, ear:60, memory:60, autonomy:60 };
      state.god = {};
      genericLesson({ id:'motor-guidance-test', title:'Prueba adaptativa', desc:'Prueba de ayuda progresiva.', seq:['C','D','E','F','G'] });
      const target = document.getElementById('genericTarget');
      const initial = { text: target?.textContent, visible: !!target && !target.classList.contains('hidden') };
      toggleGenericHelp();
      const hidden = !!target?.classList.contains('hidden');
      toggleGenericHelp();
      const shownAgain = !!target && !target.classList.contains('hidden');
      const requests = state.god.autonomy?.helpRequests?.length || 0;
      state = original;
      saveState();
      return { initial, hidden, shownAgain, requests };
    });
    assert.deepEqual(genericGuidanceUiAudit, { initial: { text:'C · ? · ? · ? · G', visible:true }, hidden:true, shownAgain:true, requests:1 }, 'La lección general no aplicó la pista adaptativa o no registró la solicitud');

    // No se puede aprobar memoria mientras la secuencia siga visible; al ocultarla se habilita la evaluación.
    const memoryUiAudit = await page.evaluate(() => {
      const original = clone(state);
      state.lessons = { ...(state.lessons || {}), l4: false };
      state.skills.memory = 0;
      state.god = {};
      memoryLesson();
      checkMemory();
      const beforeHide = state.god.memoryAssessment?.attempts || 0;
      hideMemory();
      mem = memoryExpectedSeq.slice();
      checkMemory();
      const afterHide = { attempts: state.god.memoryAssessment?.attempts || 0, completed: !!state.lessons.l4, memory: state.skills.memory };
      state = original;
      saveState();
      return { beforeHide, afterHide };
    });
    assert.equal(memoryUiAudit.beforeHide, 0, 'Se pudo evaluar memoria antes de ocultar la secuencia');
    assert.deepEqual(memoryUiAudit.afterHide, { attempts: 1, completed: true, memory: 10 }, 'La memoria oculta no se evaluó o no acreditó la competencia inicial');
    assert.equal((await page.evaluate(() => (document.documentElement.innerHTML.match(/function genericLesson\(l\)/g) || []).length)), 1, 'Hay definiciones duplicadas de genericLesson');

    const autonomyPanelAudit = await page.evaluate(() => {
      const html = godAutonomy();
      return { nineSkills: ['Orientación del teclado','Lectura musical','Ritmo','Mano derecha','Mano izquierda','Acordes','Oído musical','Memoria','Autonomía'].every(x => html.includes(x)), weakest: html.includes('Competencia más débil'), mode: html.includes('Modo actual') };
    });
    assert.deepEqual(autonomyPanelAudit, { nineSkills: true, weakest: true, mode: true }, 'El panel del Motor 11 no muestra sus nueve competencias y el criterio de ayuda');

    // Las nuevas pantallas de memoria y autonomía deben mostrar portugués cuando se selecciona ese idioma.
    const motorPortugueseAudit = await page.evaluate(() => {
      const oldLanguage=pianoLanguage;
      pianoLanguage='pt';
      memoryLesson();const memory=document.body.innerText;
      memory2Lesson();const memory2=document.body.innerText;
      autonomyLesson();const autonomy=document.body.innerText;
      clearTimeout(autoChallengeTimer);
      pianoLanguage=oldLanguage;
      return {memory,memory2,autonomy};
    });
    assert.match(motorPortugueseAudit.memory,/Primeira memória/i,'A primeira memória não foi traduzida para português');
    assert.match(motorPortugueseAudit.memory,/Ocultar ajuda/i,'O botão de ocultar ajuda não foi traduzido');
    assert.match(motorPortugueseAudit.memory2,/Memória em blocos curtos/i,'A memória em blocos curtos não foi traduzida');
    assert.match(motorPortugueseAudit.memory2,/sete notas/i,'A explicação da memória em blocos não foi traduzida com a quantidade correta de notas');
    assert.match(motorPortugueseAudit.memory2,/Conferir memória/i,'O botão de conferir memória não foi traduzido');
    assert.match(motorPortugueseAudit.autonomy,/Memória sem dicas/i,'A memória imediata sem pistas não foi traduzida');
    assert.match(motorPortugueseAudit.autonomy,/Conferir memória imediata/i,'O botão da prova de memória imediata não foi traduzido');

    // El oído avanzado debe traducir las opciones y evaluar la respuesta portuguesa correcta.
    const earPortugueseAudit = await page.evaluate(() => {
      const original=clone(state),oldLanguage=pianoLanguage,oldQuestion=earAdvancedState.question,oldAnswer=earAdvancedState.answer,oldStarted=earAdvancedState.started,oldRandom=Math.random,oldTone=tone;
      pianoLanguage='pt';state.earAdvanced={correct:0,total:0,byType:{},seenStimuli:[]};
      earAdvancedState.question={...earAdvancedBank.find(q=>q.id==='ea1'),_answered:false};
      earAdvancedState.answer=[];earAdvancedState.started=false;
      const html=earAdvanced();showHTML(html);
      Math.random=()=>0.5;tone=()=>{};
      earAdvancedPlay();earAdvancedAnswer('Sobe');
      const result={labels:document.body.innerText,correct:state.earAdvanced.correct,total:state.earAdvanced.total};
      Math.random=oldRandom;tone=oldTone;pianoLanguage=oldLanguage;state=original;
      earAdvancedState.question=oldQuestion;earAdvancedState.answer=oldAnswer;earAdvancedState.started=oldStarted;
      saveState();return result;
    });
    assert.match(earPortugueseAudit.labels,/Ouvido avançado/i,'O título do ouvido avançado não foi traduzido');
    assert.match(earPortugueseAudit.labels,/Sobe/i,'A opção ascendente não foi traduzida');
    assert.match(earPortugueseAudit.labels,/Desce/i,'A opção descendente não foi traduzida');
    assert.match(earPortugueseAudit.labels,/Nova pergunta/i,'A ação de nova pergunta não foi traduzida');
    assert.match(earPortugueseAudit.labels,/Correto\./i,'O feedback da resposta correta não foi traduzido');
    assert.deepEqual({correct:earPortugueseAudit.correct,total:earPortugueseAudit.total},{correct:1,total:1},'A resposta correta em português não foi reconhecida');

    // Una secuencia de memoria idéntica no puede contabilizarse como evidencia nueva tras reiniciar.
    const memoryDuplicateAudit = await page.evaluate(() => {
      const original = clone(state), oldScored = memoryAttemptScored;
      state.god={};memoryAttemptScored=false;
      const first=recordMemoryEvidence(true,'CDEFG');
      memoryAttemptScored=false;
      const duplicate=recordMemoryEvidence(true,'CDEFG');
      const attempts=state.god.memoryAssessment.attempts;
      state=original;memoryAttemptScored=oldScored;saveState();
      return {first,duplicate,attempts};
    });
    assert.deepEqual(memoryDuplicateAudit,{first:true,duplicate:false,attempts:1},'Una secuencia de memoria repetida se acreditó más de una vez');

    // La lectura rítmica debe validar la entrada inicial, las duraciones y los silencios.
    const rhythmAudit = await page.evaluate(() => {
      const p = RHYTHM_PATTERNS.find(x => x.id === 'quarter-rest');
      rhythmReadingPattern = p;
      renderRhythmReading();
      rhythmReadingTimes = rhythmPatternAttacks(p).map(beat => beat * 600);
      rhythmReadingDurations = rhythmPatternAttackDurations(p).map(duration => duration * 600);
      const before = state.skills.rhythm;
      checkRhythmReading();
      const firstPass = { message: document.getElementById('rhythmReadingMsg')?.textContent || '', score: state.skills.rhythm, delta: state.skills.rhythm - before, mastered: state.god.rhythmAssessment?.mastered?.slice() || [] };
      rhythmReadingTimes = rhythmPatternAttacks(p).map(beat => beat * 600 + 1000); // Mismo intervalo entre notas, pero entrada un compás tarde.
      rhythmReadingDurations = rhythmPatternAttackDurations(p).map(duration => duration * 600);
      checkRhythmReading();
      const lateEntryMessage = document.getElementById('rhythmReadingMsg')?.textContent || '';
      rhythmReadingTimes = [0, 600, 1200, 1800, 2400]; // Cinco ataques: incluye un ataque indebido durante el silencio.
      checkRhythmReading();
      const extraAttackMessage = document.getElementById('rhythmReadingMsg')?.textContent || '';
      rhythmReadingPattern = RHYTHM_PATTERNS.find(x => x.id === 'eighth-rest');
      return { firstPass, lateEntryMessage, extraAttackMessage, patterns: RHYTHM_PATTERNS.length, rests: RHYTHM_PATTERNS.filter(x => x.steps.some(s => s[0] === 'rest')).length, meters: [...new Set(RHYTHM_PATTERNS.map(x => x.meter))], symbols: rhythmNotation(p) };
    });
    assert.match(rhythmAudit.firstPass.message, /Ritmo correcto/i, 'Un patrón rítmico exacto no fue aprobado');
    assert.equal(rhythmAudit.firstPass.delta, 2, 'La competencia rítmica no se acreditó una sola vez por patrón');
    assert.equal(rhythmAudit.firstPass.mastered.length, 1, 'No se guardó el patrón rítmico dominado');
    assert.match(rhythmAudit.lateEntryMessage, /antes del pulso|tarde|entrada/i, 'La evaluación no detectó una entrada fuera del primer pulso');
    assert.match(rhythmAudit.extraAttackMessage, /Faltan o sobran ataques/i, 'La evaluación permitió tocar durante un silencio');
    assert.equal(rhythmAudit.patterns, 13, 'La lectura rítmica no contiene los trece patrones definidos');
    assert.deepEqual(rhythmAudit.meters.sort(), ['2/4','3/4','4/4','6/8'], 'La lectura rítmica no cubre los cuatro compases previstos');
    assert.equal(rhythmAudit.rests, 4, 'No se enseñan los cuatro patrones que contienen silencios de negra, corchea y contratiempo');
    assert.match(rhythmAudit.symbols, /𝄽/, 'La notación no representa el silencio de negra');

    // La misma evidencia musical no puede volver a inflar las competencias al reiniciar el ejercicio.
    const uniqueEvidenceAudit = await page.evaluate(() => {
      const original = clone(state);
      state.skills = { orientation:0, rhythm:0, right:0, left:0, chords:0, ear:0, memory:0, autonomy:0 };
      state.god = {};
      const first = awardUniqueSkillEvidence('phrases','p1',{right:3,left:3,rhythm:4});
      const duplicate = awardUniqueSkillEvidence('phrases','p1',{right:3,left:3,rhythm:4});
      const different = awardUniqueSkillEvidence('phrases','p2',{right:3,left:3,rhythm:4});
      const result = { first, duplicate, different, skills:{right:state.skills.right,left:state.skills.left,rhythm:state.skills.rhythm}, ledger:state.god.skillEvidence.phrases };
      state = original;
      saveState();
      return result;
    });
    assert.deepEqual(uniqueEvidenceAudit, { first:true, duplicate:false, different:true, skills:{right:6,left:6,rhythm:8}, ledger:['p1','p2'] }, 'La misma evidencia se pudo acreditar más de una vez o se bloqueó un ejercicio nuevo');

    // El entrenamiento auditivo debe producir acordes/progresiones con respuestas posibles y no acreditar el mismo sonido dos veces.
    const earVariationAudit = await page.evaluate(() => {
      const original = clone(state);
      const oldRandom = Math.random, oldTone = tone;
      tone = () => {};
      const chordAnswers = [];
      const progressionAnswers = [];
      try {
        ['chord','progression'].forEach(type => {
          [0,0.5,0.99].forEach(randomValue => {
            Math.random = () => randomValue;
            const q = { type, _answered:false };
            earAdvancedState.question = q;
            earAdvancedPlay();
            (type==='chord'?chordAnswers:progressionAnswers).push({
              answer:q.expectedAnswer,
              notes:q.playNotes,
              chords:q.playChords
            });
          });
        });
      } finally {
        Math.random = oldRandom;
        tone = oldTone;
      }
      state.earAdvanced = { correct:0,total:0,byType:{},seenStimuli:[] };
      const q1 = { type:'memory',playNotes:[60,62,64,62],_answered:false,xp:1 };
      const q2 = { type:'memory',playNotes:[60,62,64,62],_answered:false,xp:1 };
      const q3 = { type:'memory',playNotes:[60,64,67,64],_answered:false,xp:1 };
      state.earAdvanced = { correct:0,total:0,byType:{},seenStimuli:[] };
      earAdvancedAnswer('vi–IV–I–V');
      const progressionAnswerAccepted = state.earAdvanced.correct === 1;
      state.earAdvanced = { correct:0,total:0,byType:{},seenStimuli:[] };
      const first = recordEarAdvancedResult(q1,true);
      const duplicate = recordEarAdvancedResult(q2,true);
      const newStimulus = recordEarAdvancedResult(q3,true);
      const result = {
        chordAnswers:chordAnswers.map(x=>x.answer),
        progressionAnswers:progressionAnswers.map(x=>x.answer),
        chordsHaveThreeNotes:chordAnswers.every(x=>x.chords.length===2&&x.chords.every(c=>c.length===3)),
        progressionsHaveFourChords:progressionAnswers.every(x=>x.chords.length===5&&x.chords.slice(1).length===4&&x.chords.every(c=>c.length===3)),
        progressionAnswerAccepted,
        first,duplicate,newStimulus,
        scored:state.earAdvanced.total
      };
      state = original;
      saveState();
      return result;
    });
    assert.deepEqual(earVariationAudit.chordAnswers, ['Tónica','Dominante','Relativa menor'], 'El oído avanzado no genera las tres calidades de acorde');
    assert.deepEqual(earVariationAudit.progressionAnswers, ['I-V-vi-IV','I-vi-IV-V','vi-IV-I-V'], 'El oído avanzado no genera las tres progresiones');
    assert.equal(earVariationAudit.chordsHaveThreeNotes, true, 'Un acorde auditivo no contiene tres notas');
    assert.equal(earVariationAudit.progressionsHaveFourChords, true, 'La progresión no contiene cuatro acordes precedidos por la tónica de referencia');
    assert.equal(earVariationAudit.progressionAnswerAccepted, true, 'La opción de progresión con guiones tipográficos no fue reconocida');
    assert.deepEqual({first:earVariationAudit.first,duplicate:earVariationAudit.duplicate,newStimulus:earVariationAudit.newStimulus,scored:earVariationAudit.scored}, {first:true,duplicate:false,newStimulus:true,scored:2}, 'Se pudo puntuar dos veces el mismo estímulo auditivo');

    // Memoria y autonomía deben generar frases nuevas, y las pistas parciales deben corresponder a la frase real.
    const randomizedMemoryAudit = await page.evaluate(() => {
      const oldRandom = Math.random;
      let index = 0;
      const values = [0,0.2,0.4,0.6,0.8];
      Math.random = () => values[index++ % values.length];
      try {
        memoryLesson();
        const first = { seq:memoryExpectedSeq.slice(), visible:document.getElementById('memoryBox')?.textContent || '' };
        memory2Lesson();
        const second = { seq:memoryExpectedSeq.slice(), clue:document.querySelector('.memory')?.textContent || '' };
        autonomyLesson();
        const third = { seq:patternExpected.slice(), visible:document.getElementById('autoHelp')?.textContent || '' };
        clearTimeout(autoChallengeTimer);
        return { first,second,third };
      } finally {
        Math.random = oldRandom;
        clearTimeout(autoChallengeTimer);
      }
    });
    assert.equal(randomizedMemoryAudit.first.seq.length,5,'La memoria inicial no genera cinco notas');
    assert.equal(randomizedMemoryAudit.first.visible.replaceAll(' ','').replaceAll('·',''),randomizedMemoryAudit.first.seq.join(''),'La memoria inicial no muestra la secuencia que se evalúa');
    assert.equal(randomizedMemoryAudit.second.seq.length,7,'La memoria con huecos no genera siete notas');
    assert.equal(randomizedMemoryAudit.second.clue.split('·').length,7,'La memoria con huecos no muestra siete posiciones');
    assert.equal(randomizedMemoryAudit.third.seq.length,7,'El desafío de autonomía no genera siete notas');
    assert.equal(randomizedMemoryAudit.third.visible.replaceAll(' ','').replaceAll('·',''),randomizedMemoryAudit.third.seq.join(''),'La autonomía no muestra la secuencia que luego evalúa');

    // Los acordes del acompañamiento solo acreditan una vez cada posición de una progresión concreta.
    const chordEvidenceAudit = await page.evaluate(() => {
      const original = clone(state);
      const oldAccomp = { ...accomp, progression:accomp.progression.slice() };
      const oldPanel = document.getElementById('accDetected');
      const panel = document.createElement('div'); panel.id='accDetected'; document.body.appendChild(panel);
      state.skills.chords=0;state.god={};
      accomp.progression=['C','Am','F','G'];accomp.step=0;
      accChordFeedback('C');accChordFeedback('C');
      const afterDuplicate={score:state.skills.chords,ledger:state.god.skillEvidence?.accompaniment?.slice()||[]};
      accomp.step=1;accChordFeedback('Am');accChordFeedback('Am');
      const afterNext={score:state.skills.chords,ledger:state.god.skillEvidence?.accompaniment?.slice()||[]};
      accomp.step=2;accChordFeedback('G');
      const afterWrong=state.skills.chords;
      panel.remove();if(oldPanel)document.body.appendChild(oldPanel);
      state=original;Object.assign(accomp,oldAccomp);saveState();
      return {afterDuplicate,afterNext,afterWrong};
    });
    assert.deepEqual(chordEvidenceAudit.afterDuplicate,{score:1,ledger:['C-Am-F-G:0']},'El mismo acorde en el mismo paso sumó puntos más de una vez');
    assert.deepEqual(chordEvidenceAudit.afterNext,{score:2,ledger:['C-Am-F-G:0','C-Am-F-G:1']},'Un acorde correcto en un paso nuevo no fue acreditado');
    assert.equal(chordEvidenceAudit.afterWrong,2,'Un acorde incorrecto sumó puntos de competencia');

    // Las lecciones de acordes exigen C, G, Am y F; no se puede aprobar con cuatro acordes arbitrarios.
    const chordLessonAudit = await page.evaluate(() => {
      const oldComplete=complete,oldToast=toast,oldHits=chordHits,oldSequence=chordSequence;
      const completed=[],messages=[];
      complete=id=>completed.push(id);toast=message=>messages.push(String(message));
      chordHits=new Set(['D','Em','E','G']);chordSequence=[];
      checkChords('l6');const arbitraryAccepted=completed.includes('l6');
      chordHits=new Set(['C','G','Am','F']);chordSequence=[];
      checkChords('l6');const correctSetAccepted=completed.includes('l6');
      completed.length=0;chordSequence=['G','C'];checkChords('l11');const wrongOrderAccepted=completed.includes('l11');
      completed.length=0;chordSequence=['C','G'];checkChords('l11');const correctOrderAccepted=completed.includes('l11');
      complete=oldComplete;toast=oldToast;chordHits=oldHits;chordSequence=oldSequence;
      return {arbitraryAccepted,correctSetAccepted,wrongOrderAccepted,correctOrderAccepted};
    });
    assert.deepEqual(chordLessonAudit,{arbitraryAccepted:false,correctSetAccepted:true,wrongOrderAccepted:false,correctOrderAccepted:true},'La evaluación de acordes aceptó acordes incorrectos o rechazó la progresión correcta');

    // La misma frase auditiva no debe acreditar memoria dos veces, aunque aparezca en otra lección.
    const autonomyPhraseAudit = await page.evaluate(() => {
      const original=clone(state),oldComplete=complete,oldLesson=courseAutoLessonData,oldExpected=courseAutoExpected.slice(),oldPlayed=courseAutoPlayed.slice(),oldArmed=courseAutoArmed;
      state.skills.memory=0;state.skills.autonomy=0;state.lessons={};state.god={};
      complete=id=>{state.lessons[id]=true};
      courseAutoExpected=[60,62,64];courseAutoPlayed=[60,62,64];courseAutoLessonData={id:'auto-a'};courseAutoArmed=true;checkCourseAuto();
      const first=state.skills.memory;
      courseAutoLessonData={id:'auto-b'};courseAutoExpected=[60,62,64];courseAutoPlayed=[60,62,64];courseAutoArmed=true;checkCourseAuto();
      const duplicate=state.skills.memory;
      courseAutoLessonData={id:'auto-c'};courseAutoExpected=[60,64,67];courseAutoPlayed=[60,64,67];courseAutoArmed=true;checkCourseAuto();
      const different=state.skills.memory;
      state=original;complete=oldComplete;courseAutoLessonData=oldLesson;courseAutoExpected=oldExpected;courseAutoPlayed=oldPlayed;courseAutoArmed=oldArmed;saveState();
      return {first,duplicate,different};
    });
    assert.deepEqual(autonomyPhraseAudit,{first:2,duplicate:2,different:4},'Una frase auditiva idéntica volvió a acreditar memoria en otra lección');

    // La misma coordinación de manos no acredita otra vez si aparece en una lección distinta.
    const twoHandsEvidenceAudit = await page.evaluate(() => {
      const original=clone(state),oldComplete=complete,oldData=courseTwoHandsLessonData,oldEvents=courseTwoHandsEvents.slice(),oldStep=courseTwoHandsStep,oldStarted=courseTwoHandsStarted;
      state.skills.left=0;state.skills.right=0;state.skills.chords=0;state.god={};state.lessons={};
      complete=id=>{state.lessons[id]=true};
      const event={left:[48,52,55],right:60};
      courseTwoHandsEvents=[event];courseTwoHandsStep=1;courseTwoHandsLessonData={id:'th-a'};checkCourseTwoHands();
      const first={left:state.skills.left,right:state.skills.right,chords:state.skills.chords};
      courseTwoHandsLessonData={id:'th-b'};checkCourseTwoHands();
      const duplicate={left:state.skills.left,right:state.skills.right,chords:state.skills.chords};
      courseTwoHandsEvents=[{left:[48,52,55],right:62}];courseTwoHandsStep=1;courseTwoHandsLessonData={id:'th-c'};checkCourseTwoHands();
      const different={left:state.skills.left,right:state.skills.right,chords:state.skills.chords};
      state=original;complete=oldComplete;courseTwoHandsLessonData=oldData;courseTwoHandsEvents=oldEvents;courseTwoHandsStep=oldStep;courseTwoHandsStarted=oldStarted;saveState();
      return {first,duplicate,different};
    });
    assert.deepEqual(twoHandsEvidenceAudit,{first:{left:1,right:1,chords:0},duplicate:{left:1,right:1,chords:0},different:{left:2,right:2,chords:0}},'La demostración secuencial de dos manos acreditó indebidamente acordes simultáneos');

    // La guía de digitación no debe afirmar que detecta el dedo físico: solo puede verificar notas y pulso.
    const techniqueHonestyAudit = await page.evaluate(() => {
      const oldLanguage=pianoLanguage,oldExercise=techniqueExercise,oldStep=techniqueStep,oldStarted=techniqueStarted,oldTimes=techniqueTimes.slice(),oldAwarded=techniqueAwarded;
      techniqueExercise={hand:'Derecha',tempo:80,title:'Prueba de digitación',focus:'Prueba',notes:[60,62],fingers:[1,2]};
      techniqueStep=0;techniqueStarted=false;pianoLanguage='es';
      const spanish=techniqueView();
      pianoLanguage='pt';const portugueseHtml=techniqueView();showHTML(portugueseHtml);const portuguese=document.getElementById('main')?.innerText||'';startTechnique();const startPrompt=document.getElementById('techniqueMsg')?.textContent||'';
      pianoLanguage=oldLanguage;techniqueExercise=oldExercise;techniqueStep=oldStep;techniqueStarted=oldStarted;techniqueTimes=oldTimes;techniqueAwarded=oldAwarded;
      return {spanish,portuguese,startPrompt};
    });
    assert.match(techniqueHonestyAudit.spanish,/no puede detectar qué dedo físico presionaste/i,'La guía de técnica promete detectar un dedo que la app no puede medir');
    assert.match(techniqueHonestyAudit.portuguese,/não consegue detectar qual dedo físico/i,'A explicação sobre dedilhado não foi localizada em português');
    assert.match(techniqueHonestyAudit.startPrompt,/Comece:/i,'O comando de início da técnica não foi traduzido');

    // Cambiar solo el dedo recomendado no crea evidencia nueva: el navegador no puede saber qué dedo físico se usó.
    const techniqueEvidenceAudit = await page.evaluate(() => {
      const original=clone(state),oldExercise=techniqueExercise,oldStep=techniqueStep,oldTimes=techniqueTimes.slice(),oldAwarded=techniqueAwarded,oldStarted=techniqueStarted;
      state.skills.right=0;state.god={};
      techniqueExercise={hand:'Derecha',tempo:80,title:'Prueba',focus:'',notes:[60,62],fingers:[1,2]};
      techniqueStep=2;techniqueTimes=[0,750];techniqueAwarded=false;techniqueStarted=true;checkTechnique();
      const first=state.skills.right;
      techniqueExercise={...techniqueExercise,fingers:[2,3]};techniqueStep=2;techniqueTimes=[0,750];techniqueAwarded=false;techniqueStarted=true;checkTechnique();
      const duplicate=state.skills.right;
      state=original;techniqueExercise=oldExercise;techniqueStep=oldStep;techniqueTimes=oldTimes;techniqueAwarded=oldAwarded;techniqueStarted=oldStarted;saveState();
      return {first,duplicate};
    });
    assert.deepEqual(techniqueEvidenceAudit,{first:3,duplicate:3},'Cambiar solo la digitación teórica volvió a sumar una habilidad que no puede medirse');

    // La recuperación/mezcla de respaldos debe conservar los registros que impiden volver a puntuar la misma evidencia.
    const evidenceMergeAudit = await page.evaluate(() => {
      const a=clone(defaultState),b=clone(defaultState);
      a.god.skillEvidence={phrases:['p1'],twoHands:['th1']};
      b.god.skillEvidence={phrases:['p2'],courseAuto:['seq1']};
      a.god.twoHandsAssessment=['l61'];b.god.twoHandsAssessment=['l62'];
      a.god.memoryAssessment={attempts:2,correct:1,batchAttempts:2,batchCorrect:1,batches:0,skillPoints:0,seenSequences:['CDEFG']};
      b.god.memoryAssessment={attempts:3,correct:2,batchAttempts:0,batchCorrect:0,batches:1,skillPoints:2,seenSequences:['CDEFGAB']};
      a.god.rhythmAssessment={mastered:['q4']};b.god.rhythmAssessment={mastered:['e8']};
      a.earAdvanced={correct:2,total:3,skillMilestones:0,seenStimuli:['stim-a'],byType:{direction:{correct:1,total:2}}};
      b.earAdvanced={correct:3,total:4,skillMilestones:1,seenStimuli:['stim-b'],byType:{direction:{correct:2,total:3}}};
      const merged=mergeProgressStates(a,b);
      return {
        evidence:merged.god.skillEvidence,
        twoHands:merged.god.twoHandsAssessment,
        memory:merged.god.memoryAssessment,
        rhythm:merged.god.rhythmAssessment.mastered,
        ear:merged.earAdvanced
      };
    });
    assert.deepEqual(evidenceMergeAudit.evidence,{phrases:['p1','p2'],twoHands:['th1'],courseAuto:['seq1']},'La mezcla de respaldos perdió registros de evidencia única');
    assert.deepEqual(evidenceMergeAudit.twoHands,['l61','l62'],'La mezcla de respaldos perdió lecciones de dos manos ya acreditadas');
    assert.deepEqual(evidenceMergeAudit.memory.seenSequences,['CDEFG','CDEFGAB'],'La mezcla de respaldos permitió repetir secuencias de memoria');
    assert.deepEqual(evidenceMergeAudit.rhythm,['q4','e8'],'La mezcla de respaldos perdió patrones rítmicos dominados');
    assert.deepEqual(evidenceMergeAudit.ear.seenStimuli,['stim-a','stim-b'],'La mezcla de respaldos permitió repetir estímulos de oído');

    // La coordinación de dos manos exige el pulso, no solo reunir las notas correctas.
    const twoHandsTimingAudit = await page.evaluate(() => {
      const original=clone(state),oldPhrase=twoHandsPhrase,oldStep=twoHandsStep,oldTimes=twoHandsTimes.slice(),oldAwarded=twoHandsAwarded,oldStarted=twoHandsStarted,oldDurationSamples=twoHandsDurationSamples;
      state.skills.left=0;state.skills.right=0;state.skills.chords=0;state.god={};
      const oldMessage=document.getElementById('twoHandsMsg'),message=document.createElement('div');message.id='twoHandsMsg';document.body.appendChild(message);
      twoHandsPhrase=MUSICAL_PHRASES[0];twoHandsStep=twoHandsPhrase.events.length;twoHandsAwarded=false;twoHandsStarted=true;
      twoHandsTimes=Array.from({length:8},(_,i)=>i*833);
      twoHandsDurationSamples={left:Array(15).fill(1250),right:Array(8).fill(730)};
      checkTwoHands();
      const onBeat={left:state.skills.left,right:state.skills.right,chords:state.skills.chords};
      twoHandsStep=twoHandsPhrase.events.length;twoHandsAwarded=false;twoHandsStarted=true;
      twoHandsTimes=[0,833,1666,4000,4833,5666,6499,7332];
      checkTwoHands();
      const offBeat={left:state.skills.left,right:state.skills.right,chords:state.skills.chords,message:document.getElementById('twoHandsMsg')?.textContent||''};
      message.remove();if(oldMessage)document.body.appendChild(oldMessage);state=original;twoHandsPhrase=oldPhrase;twoHandsStep=oldStep;twoHandsTimes=oldTimes;twoHandsAwarded=oldAwarded;twoHandsStarted=oldStarted;twoHandsDurationSamples=oldDurationSamples;saveState();
      return {onBeat,offBeat};
    });
    assert.deepEqual(twoHandsTimingAudit.onBeat,{left:3,right:3,chords:2},'Una coordinación a tempo no acreditó ambas manos y acordes');
    assert.deepEqual({left:twoHandsTimingAudit.offBeat.left,right:twoHandsTimingAudit.offBeat.right,chords:twoHandsTimingAudit.offBeat.chords},{left:3,right:3,chords:2},'Una frase fuera de pulso sumó competencias como si estuviera coordinada');
    assert.match(twoHandsTimingAudit.offBeat.message,/pulso|acelerando|atrasan/i,'La evaluación no explicó el error de pulso');

    // La práctica de dos manos también debe localizar su pantalla y las instrucciones dinámicas al portugués.
    const twoHandsPortugueseAudit = await page.evaluate(() => {
      const oldLanguage=pianoLanguage,oldPhrase=twoHandsPhrase,oldStep=twoHandsStep,oldWindow=twoHandsWindow.slice(),oldStarted=twoHandsStarted;
      pianoLanguage='pt';twoHandsPhrase=TWO_HANDS_PHRASES[0];twoHandsStep=0;twoHandsWindow=[];twoHandsStarted=false;
      showHTML(twoHandsView());const screen=document.body.innerText;
      startTwoHands();const prompt=document.getElementById('twoHandsMsg')?.textContent||'';
      clearTimeout(twoHandsWindowTimer);pianoLanguage=oldLanguage;twoHandsPhrase=oldPhrase;twoHandsStep=oldStep;twoHandsWindow=oldWindow;twoHandsStarted=oldStarted;
      return {screen,prompt};
    });
    assert.match(twoHandsPortugueseAudit.screen,/Duas mãos/i,'A tela de coordenação de duas mãos não foi traduzida');
    assert.match(twoHandsPortugueseAudit.screen,/Progressão/i,'A indicação da progressão não foi traduzida');
    assert.match(twoHandsPortugueseAudit.screen,/Nova frase/i,'O botão de nova frase não foi traduzido');
    assert.match(twoHandsPortugueseAudit.prompt,/Comece pelo primeiro bloco/i,'A instrução dinâmica de início não foi traduzida');

    // Simular progreso y recarga en el mismo navegador.
    await page.evaluate(() => {
      state.lessons = { ...(state.lessons || {}), l1: true };
      selectLibraryPiece('rp10');
      state.repertoireProgress = { ...(state.repertoireProgress || {}), rp10: 50 };
      saveRepertoireSession('learn', 3);
      saveState();
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof window.selectLibraryPiece === 'function', null, { timeout: 20000 });
    const restored = await page.evaluate(() => ({
      lesson: state.lessons.l1,
      progress: state.repertoireProgress.rp10,
      session: state.repertoireSessions.rp10
    }));
    assert.equal(restored.lesson, true, 'La lección no sobrevivió a la recarga');
    assert.equal(restored.progress, 50, 'El porcentaje de repertorio no sobrevivió a la recarga ni se conservó el mejor progreso');
    assert.equal(restored.session.mode, 'learn', 'No se restauró el modo de la sesión');
    assert.equal(restored.session.index, 3, 'No se restauró el índice de la sesión');
    await page.evaluate(() => { selectLibraryPiece('rp10'); startRepertoireLearn(); });
    const resumedLearn = await page.evaluate(() => ({ index: repertoireLearnIndex, count: document.getElementById('repertoireCount')?.textContent || '', note: document.getElementById('repertoireCurrentNoteName')?.textContent || '' }));
    assert.equal(resumedLearn.index, 3, 'El aprendizaje no retomó desde la cuarta nota');
    assert.match(resumedLearn.count, /^3 \/ /, 'El contador de aprendizaje no refleja las notas ya realizadas');
    assert.match(resumedLearn.note, /octava/i, 'La nota de reanudación no se mostró');
    await page.evaluate(() => {
      const piece = repertoireLibrary.find(item => item.id === 'rp10');
      selectLibraryPiece('rp10');
      state.repertoireMilestones = state.repertoireMilestones || {};state.repertoireMilestones.rp10 = state.repertoireMilestones.rp10 || {};delete state.repertoireMilestones.rp10.play;
      repertoireInput = piece.notes.slice(0, 2);
      saveRepertoireSession('play', 2);
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof window.selectLibraryPiece === 'function', null, { timeout: 20000 });
    await page.evaluate(() => { selectLibraryPiece('rp10'); startRepertoire(); });
    const resumedPlay = await page.evaluate(() => ({ notes: repertoireInput.slice(), count: document.getElementById('repertoireCount')?.textContent || '' }));
    assert.equal(resumedPlay.notes.length, 2, 'La interpretación no recuperó las dos notas guardadas');
    await page.evaluate(() => stopRepertoirePractice());
    // Motor 06: subir un MIDI fixture, reproducirlo y practicar las notas en orden.
    const tinyMidi = Buffer.concat([
      Buffer.from('MThd'), Buffer.from([0,0,0,6,0,0,0,1,1,0xE0]),
      Buffer.from('MTrk'), Buffer.from([0,0,0,31]),
      Buffer.from([0,0x90,60,100,0x83,0x60,0x80,60,0,0,0x90,62,100,0x83,0x60,0x80,62,0,0,0x90,64,100,0x83,0x60,0x80,64,0,0,0xFF,0x2F,0])
    ]);
    await page.evaluate(() => show('settings'));
    assert.ok(await page.locator('button[onclick="openAdvancedSystem()"]').count() > 0, 'El acceso a Sistema avanzado no aparece en Ajustes');
    await page.evaluate(() => { openAdvancedSystem(); openGodFeature('06'); });
    await page.locator('#musicFile').setInputFiles({ name: 'smoke-melody.mid', mimeType: 'audio/midi', buffer: tinyMidi });
    await page.waitForFunction(() => document.body.innerText.includes('3 notas'), null, { timeout: 10000 });
    assert.ok(await page.locator('button[onclick*="startImportedSongPractice"]').count() > 0, 'El MIDI no aparece como canción practicable');
    const importedTestSongId = await page.evaluate(() => state.god.library.find(item => item.title === 'smoke-melody.mid')?.id);
    assert.ok(importedTestSongId, 'No se guardó el MIDI importado en la biblioteca');
    await page.evaluate(id => startImportedSongPractice(id), importedTestSongId);
    assert.match(await page.locator('.card').last().innerText(), /C4|Do \(C\)/, 'La primera nota MIDI importada no se presenta como Do4');
    await page.evaluate(() => pressKey(60));
    assert.match(await page.locator('.card').last().innerText(), /1 \/ 3/, 'La práctica no avanzó tras tocar la primera nota');
    assert.ok(await page.evaluate(id => (state.god.music?.songPractice?.[id]?.history||[]).length===1, importedTestSongId), 'La nota tocada no quedó guardada en el historial de la canción');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof window.startImportedSongPractice === 'function', null, { timeout: 20000 });
    await page.evaluate(id => startImportedSongPractice(id), importedTestSongId);
    const resumedSong = await page.evaluate(() => ({index:importedSongPractice.index,correct:importedSongPractice.correct,history:importedSongPractice.history.length}));
    assert.deepEqual(resumedSong,{index:1,correct:1,history:1},'La canción no recuperó el punto de avance y el historial tras recargar');
    await page.evaluate(() => pressKey(60));
    assert.match(await page.locator('#importedSongFeedback').innerText(), /se esperaba|no avanzamos todavía|wrong note|esperado/i, 'No se informó que el error quedó registrado y que la práctica continúa');
    assert.ok(await page.evaluate(id => (state.god.music?.songPractice?.[id]?.history||[]).some(x=>x.correct===false), importedTestSongId), 'El error de la canción no quedó guardado');
    assert.match(await page.locator('#songAccuracyText').innerText(), /50%/, 'El porcentaje de acierto de la canción no se actualizó tras el error');
    await page.evaluate(() => skipImportedSongNote());
    assert.match(await page.locator('#songAccuracyText').innerText(), /33%/, 'El porcentaje de la canción no incluyó la nota omitida');
    assert.match(await page.locator('.card').last().innerText(), /Frase completada|2 \/ 3|Avance total/, 'La frase MIDI no se completó al omitir la nota pendiente');
    assert.ok(await page.evaluate(id => (state.god.music?.songPractice?.[id]?.history||[]).some(x=>x.skipped), importedTestSongId), 'La nota omitida no quedó registrada en el historial');
    await page.evaluate(() => stopImportedSongPlayback());

    // Motor 06: la reproducción corrida debe iluminar notas y contar desde la primera, sin quedar sonando al terminar.
    await page.evaluate(() => { restartImportedSongPractice(); setImportedSongTempo(0.5); playImportedSongPractice(); });
    await page.waitForFunction(() => document.getElementById('songProgressText')?.textContent === '1 / 3', null, { timeout: 5000 });
    const firstPlaybackNote = await page.evaluate(() => ({
      highlighted: !!document.querySelector('.imported-song-keys .key[data-midi="60"].target-note'),
      playing: importedSongPractice.playing,
      progress: document.getElementById('songProgressText')?.textContent
    }));
    assert.deepEqual(firstPlaybackNote,{highlighted:true,playing:true,progress:'1 / 3'},'La reproducción corrida no iluminó/contó la primera nota correctamente');
    await page.waitForFunction(() => document.getElementById('songProgressText')?.textContent === '3 / 3', null, { timeout: 5000 });
    await page.waitForFunction(() => !importedSongPractice.playing, null, { timeout: 5000 });
    assert.equal(await page.locator('#songProgressText').innerText(),'3 / 3','La reproducción corrida no llegó al final del MIDI');
    assert.equal(await page.evaluate(() => importedSongPractice.playing),false,'La reproducción MIDI siguió activa después de terminar');

    // Sistema: importar un archivo JSON real debe combinarlo con el progreso local y sobrevivir a la recarga.
    await page.evaluate(() => {
      changePianoLanguage('es');
      state.lessons = { ...(state.lessons || {}), '__smoke_local_backup__': true };
      saveState();
      show('settings');
    });
    const backupInput = page.locator('input[type="file"][accept="application/json,.json"]');
    assert.equal(await backupInput.count(), 1, 'El selector real de respaldo no aparece en Sistema');
    const importedBackup = await page.evaluate(() => {
      const profile = JSON.parse(JSON.stringify(state));
      profile.lessons = { ...(profile.lessons || {}), '__smoke_file_backup__': true };
      profile.day = Math.max(2, profile.day || 1);
      profile.xp = Math.max(10, profile.xp || 0);
      return { schema: 'autonomia-piano-profile', version: 40, state: profile };
    });
    page.once('dialog', dialog => dialog.accept());
    await backupInput.setInputFiles({
      name: 'autonomia-smoke-backup.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(importedBackup))
    });
    await page.waitForTimeout(1200);
    const importDebug = await page.evaluate(() => ({
      local: state.lessons?.['__smoke_local_backup__'] === true,
      file: state.lessons?.['__smoke_file_backup__'] === true,
      toast: document.getElementById('toast')?.textContent || '',
      day: state.day,
      xp: state.xp
    }));
    assert.equal(importDebug.local, true, 'La importación eliminó el progreso local. Diagnóstico: ' + JSON.stringify(importDebug));
    assert.equal(importDebug.file, true, 'La importación no incorporó el progreso del archivo. Diagnóstico: ' + JSON.stringify(importDebug));
    assert.ok(importDebug.day >= 2, 'La importación redujo el día de progreso. Diagnóstico: ' + JSON.stringify(importDebug));
    assert.ok(importDebug.xp >= 10, 'La importación redujo la experiencia acumulada. Diagnóstico: ' + JSON.stringify(importDebug));
    assert.match(importDebug.toast, /(?:Perfil importado|Respaldo importado y combinado)/i, 'La aplicación no confirmó la importación. Diagnóstico: ' + JSON.stringify(importDebug));
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof window.importProfile === 'function', null, { timeout: 20000 });
    const importedBackupAfterReload = await page.evaluate(() => ({
      local: state.lessons?.['__smoke_local_backup__'] === true,
      file: state.lessons?.['__smoke_file_backup__'] === true
    }));
    assert.deepEqual(importedBackupAfterReload, { local: true, file: true }, 'La importación de archivo no combinó ambos progresos o no persistió tras recargar');
    await page.evaluate(() => {
      delete state.lessons['__smoke_local_backup__'];
      delete state.lessons['__smoke_file_backup__'];
      saveState();
    });

    assert.deepEqual(pageErrors, [], 'La aplicación produjo errores JavaScript: ' + pageErrors.join(' | '));

    console.log('PASS: carga inicial');
    console.log('PASS: nombre y octava de la nota visibles');
    console.log('PASS: progreso de lecciones y repertorio tras recarga');
    console.log('PASS: sin errores JavaScript de página');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
