const $ = selector => document.querySelector(selector);
const canvas = $('canvas');
const ctx = canvas.getContext('2d', {alpha:false});
const status = $('output');
const url = 'data/lemmings.zip';
const config = `[dosbox]
machine=svga_s3
memsize=16
[cpu]
core=auto
cycles=18000
[sblaster]
sbtype=sb16
sbbase=220
irq=7
dma=1
[autoexec]
@echo off
mount c .
c:
l3f.exe
`;
let ci, audio, gain, nextTime = 0, pixels, paused = false;
emulators.pathPrefix = './';

function frame(rgb, rgba) {
  if (ci.width() !== canvas.width || ci.height() !== canvas.height || !pixels) {
    canvas.width = ci.width();
    canvas.height = ci.height();
    pixels = ctx.createImageData(canvas.width, canvas.height);
    pixels.data.fill(255);
  }
  if (rgba) pixels.data.set(rgba);
  else if (rgb) {
    for (let i=0, j=0; i<rgb.length; i+=3,j+=4) {
      pixels.data[j] = rgb[i];
      pixels.data[j+1] = rgb[i+1];
      pixels.data[j+2] = rgb[i+2];
    }
  }
  ctx.putImageData(pixels,0,0);
}

function play(samples) {
  if (!samples.length || paused || audio.state !== 'running' || nextTime > audio.currentTime + 0.35) return;
  const buffer = audio.createBuffer(1, samples.length, ci.soundFrequency());
  buffer.copyToChannel(samples,0);
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.connect(gain);
  if (nextTime < audio.currentTime) nextTime = audio.currentTime + 0.06;
  source.start(nextTime);
  nextTime += buffer.duration;
}

const keys = {Escape:256, Enter:257, Tab:258, Backspace:259, Space:32, Insert:260, Delete:261,
  ArrowRight:262, ArrowLeft:263, ArrowDown:264, ArrowUp:265, PageUp:266, PageDown:267,
  Home:268, End:269, ShiftLeft:340, ControlLeft:341, AltLeft:342, ShiftRight:344,
  ControlRight:345, AltRight:346, Minus:45, Equal:61, NumpadAdd:334, NumpadSubtract:333};
for (let i=1;i<=12;i++) keys['F'+i] = 289+i;
const held = new Set();
function keyboard(event) {
  if (!ci || paused) return;
  const key = keys[event.code] ?? (/^(Key[A-Z]|Digit[0-9])$/.test(event.code) ? event.code.at(-1).charCodeAt(0) : null);
  if (!key) return;
  event.preventDefault();
  if (event.repeat) return;
  const down = event.type === 'keydown';
  if (down) held.add(key); else held.delete(key);
  ci.sendKeyEvent(key, down);
}
canvas.onkeydown = canvas.onkeyup = keyboard;
canvas.onblur = () => {
  for (const key of held) ci.sendKeyEvent(key,false);
  held.clear();
};
canvas.oncontextmenu = e => e.preventDefault();
canvas.onpointermove = e => {
  if (!ci || paused) return;
  const rect = canvas.getBoundingClientRect();
  ci.sendMouseMotion((e.clientX-rect.left)/rect.width, (e.clientY-rect.top)/rect.height);
};
canvas.onpointerdown = e => {
  if (!ci || paused) return;
  canvas.focus();
  canvas.setPointerCapture(e.pointerId);
  canvas.onpointermove(e);
  ci.sendMouseButton(e.button,true);
};
canvas.onpointerup = e => ci?.sendMouseButton(e.button,false);
canvas.onpointercancel = () => [0,1,2].forEach(b => ci?.sendMouseButton(b,false));
$('#full').onclick = async () => { await $('section').requestFullscreen(); canvas.focus(); };
$('#sound').onclick = () => {
  gain.gain.value = gain.gain.value ? 0 : 1;
  $('#sound').textContent = gain.gain.value ? 'Ton aus' : 'Ton an';
  canvas.focus();
};
$('#pause').onclick = () => {
  paused = !paused;
  if (paused) ci.pause(); else ci.resume();
  $('#pause').textContent = paused ? 'Fortsetzen' : 'Pause';
  canvas.focus();
};

// Save the complete DOS file system, not just this session's delta: otherwise
// unchanged save slots disappear on the second save after a reload.
async function disk(bytes) {
  const db = await new Promise((resolve,reject) => {
    const req = indexedDB.open('lemmings3-v153',1);
    req.onupgradeneeded = () => req.result.createObjectStore('disks');
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
  });
  try {
    return await new Promise((resolve,reject) => {
      const tx = db.transaction('disks',bytes ? 'readwrite' : 'readonly');
      const store = tx.objectStore('disks');
      const req = bytes ? store.put(bytes,'current') : store.get('current');
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}
$('#save').onclick = async () => {
  $('#save').disabled = true;
  status.textContent = 'Sichere Dateien …';
  try {
    const bytes = await ci.persist(false);
    if (!bytes?.length) throw Error('Leeres Archiv');
    await disk(bytes);
    status.textContent = 'DOS-Dateien im Browser gesichert. Laufende Level werden nicht eingefroren.';
  } catch (error) { status.textContent = 'Sichern fehlgeschlagen: ' + error; }
  finally { $('#save').disabled = false; canvas.focus(); }
};
const picker = $('#file input');
const restore = $('#resume input');
const saved = await disk().catch(()=>null);
$('#resume').hidden = !saved;
restore.checked = !!saved;
const remote = await fetch(url, {method:'HEAD'}).then(r=>r.ok).catch(()=>false);
const button = $('form button');
picker.onchange = restore.onchange = () => {
  $('#mode').disabled = restore.checked;
  $('#file').hidden = remote || restore.checked;
  button.disabled = !remote && !restore.checked && !picker.files.length;
  status.textContent = restore.checked ? 'Sicherung gefunden. Zum Laden im Spiel „Load“ wählen.'
    : button.disabled ? 'Bitte das mit import_game.py erstellte Archiv wählen.' : 'Spieldaten bereit.';
};
restore.onchange();
$('form').onsubmit = async event => {
  event.preventDefault();
  button.disabled = true;
  status.textContent = 'Starte DOSBox …';
  try {
    audio = new AudioContext();
    gain = audio.createGain();
    gain.connect(audio.destination);
    await audio.resume();
    let files;
    if (restore.checked) files = [saved, config];
    else {
      const source = remote ? await fetch(url) : picker.files[0];
      if (!source || source.ok === false) throw Error('Archiv fehlt');
      const bundle = new Uint8Array(await source.arrayBuffer());
      if (new DataView(bundle.buffer).getUint32(0,true) !== 0x04034b50) throw Error('Kein ZIP-Archiv');
      // USER.DAT from the v1.53 setup: SVGA, Sound Blaster 220/1/7, FX and music.
      const settings = {path:'user.dat', contents:Uint8Array.of(50,0,1,0,1,0,32,2,1,0,7,0,0,0,3,0,0,0,Number($('#mode').value),0)};
      files = [bundle, settings, config];
    }
    ci = await emulators.dosboxWorker(files);
    ci.events().onFrame(frame);
    ci.events().onSoundPush(play);
    ci.events().onStdout(text => {
      if (/error|illegal command/i.test(text)) status.textContent = text;
    });
    ci.events().onExit(() => { status.textContent = 'Spiel beendet. Zum Neustart neu laden.'; });
    $('form').hidden = true;
    $('nav').hidden = false;
    status.textContent = '';
    canvas.focus();
  } catch (error) {
    await audio?.close();
    status.textContent = 'Start fehlgeschlagen: ' + error;
    button.disabled = false;
  }
};
