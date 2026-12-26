// Walking, camera, conversations and chat for the RideLink office.
import * as THREE from 'three';
import { BOUNDS, DESKS, buildWorld } from './world.js';
import { makeRobot } from './people.js';
import { makeRider } from './rider.js';
import { NIGHT } from './kit.js';
import { filmNight } from './night.js';
import { makeHero } from './hero.js';
import { CREW } from './crew.js';

const $ = (id) => document.getElementById(id);
const COLORS = { 'mobile-dev': 0x2f8fff, 'backend-dev': 0xb06bff, 'qa-tester': 0xffb020, 'code-reviewer': 0xff5a5a, marketing: 0xff6fc0, operations: 0x5fc400, scout: 0x1fc7bd };
const touch = matchMedia('(pointer: coarse)').matches;
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
const turnTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

export function openOffice(DATA, chatApi) {
  // ---------- Scene ----------
  const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: !NIGHT, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  let sharpness = Math.min(devicePixelRatio, NIGHT ? 1.5 : 2);
  const scene = new THREE.Scene();
  if (!NIGHT) {
    scene.background = new THREE.Color(0xcfe6fa);
    scene.fog = new THREE.Fog(0xcfe6fa, 24, 50);
    scene.add(new THREE.HemisphereLight(0xf2f7ff, 0x9fa6c4, 1.9));
    const sun = new THREE.DirectionalLight(0xfff4e0, 2.3);
    sun.position.set(2, 15, 19); sun.target.position.set(13, 0, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(touch ? 1536 : 2560);
    Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 15, bottom: -15, near: 1, far: 45 });
    sun.shadow.normalBias = 0.035; sun.shadow.bias = -0.0004;
    scene.add(sun, sun.target);
  }

  const world = buildWorld(scene);
  const rider = NIGHT ? makeHero() : makeRider();
  scene.add(rider.group);
  const me = { x: 11, z: 15.2, angle: Math.PI, speed: 0, pace: 0, turning: 0 };
  const agents = Object.keys(COLORS).filter((id) => DATA.agents[id]).map((id) => {
    const [x, z] = DESKS[id], model = NIGHT ? CREW[id]() : makeRobot(COLORS[id]);
    model.group.position.set(x, 0, z - 0.95);
    scene.add(model.group);
    const tag = document.createElement('div');
    tag.className = 'tag cut';
    $('tags').append(tag);
    return { id, x, z: z - 0.95, model, tag, seen: false };
  });
  const spots = [...agents.map((a) => ({ agent: a, x: a.x, z: a.z + 1.2, reach: 1.9 })), ...world.things];

  // ---------- Camera ----------
  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 80);
  const orbit = { yaw: 0, pitch: NIGHT ? 0.1 : 0.24, distance: 4.3, idle: 9 };
  const eye = new THREE.Vector3(11, 3, 21), look = new THREE.Vector3(11, 1.4, 14);
  const night = NIGHT ? filmNight(renderer, scene, camera, world.hall, touch) : null;
  function resize() {
    renderer.setPixelRatio(sharpness);
    renderer.setSize(innerWidth, innerHeight, false);
    night?.resize(sharpness);
    camera.aspect = innerWidth / innerHeight;
    camera.fov = camera.aspect < 0.8 ? 62 : 46;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  // ---------- Input ----------
  const keys = new Set(), stick = { x: 0, y: 0 };
  let talk = null, chatWith = null, near = null, muted = false, audio = null;
  const DIRECTIONS = { ArrowUp: [0, 1], w: [0, 1], ArrowDown: [0, -1], s: [0, -1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] };
  const name = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
  addEventListener('keydown', (e) => {
    if (chatWith) { if (e.key === 'Escape') closeChat(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = name(e);
    if (DIRECTIONS[k] || k === 'Shift' || k === 'q') { keys.add(k); if (k !== 'Shift') e.preventDefault(); }
    else if (['Enter', ' ', 'e'].includes(k)) { if (!e.repeat) action(); e.preventDefault(); }
    else if (k === 'r' && talk?.agent) { openChat(talk.agent.id); e.preventDefault(); }
    else if (k === 'c') { openChat(chatLast); e.preventDefault(); }
    else if (k === 'Escape' && talk) endTalk();
    else if (k === 'm') muted = !muted;
  });
  addEventListener('keyup', (e) => keys.delete(name(e)));
  addEventListener('blur', () => keys.clear());
  // Drag to look. On touch screens the left half is the joystick.
  const view = $('view'), drags = new Map(), knob = $('knob'), pad = $('stick');
  view.addEventListener('pointerdown', (e) => {
    if (talk) { action(); return; }
    const walking = e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.5 && ![...drags.values()].some((d) => d.walking);
    drags.set(e.pointerId, { walking, x: e.clientX, y: e.clientY });
    try { view.setPointerCapture(e.pointerId); } catch { /* the finger already lifted */ }
    if (walking) { pad.style.left = `${e.clientX}px`; pad.style.top = `${e.clientY}px`; pad.classList.add('on'); }
  });
  view.addEventListener('pointermove', (e) => {
    const drag = drags.get(e.pointerId);
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (drag.walking) {
      const size = Math.hypot(dx, dy), k = size > 52 ? 52 / size : 1;
      stick.x = (dx * k) / 52; stick.y = (-dy * k) / 52;
      knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
      return;
    }
    orbit.yaw -= dx * 0.0052; orbit.pitch = Math.max(-0.02, Math.min(0.62, orbit.pitch + dy * 0.0036)); orbit.idle = 0;
    drag.x = e.clientX; drag.y = e.clientY;
  });
  const lift = (e) => { const drag = drags.get(e.pointerId); drags.delete(e.pointerId); if (drag?.walking) { stick.x = stick.y = 0; knob.style.transform = ''; pad.classList.remove('on'); } };
  ['pointerup', 'pointercancel'].forEach((type) => view.addEventListener(type, lift));
  view.addEventListener('wheel', (e) => { orbit.distance = Math.max(2.6, Math.min(6.5, orbit.distance + e.deltaY * 0.003)); e.preventDefault(); }, { passive: false });

  function blip(pitch, length = 0.05) {
    if (muted) return;
    try {
      audio = audio || new AudioContext();
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = 'triangle'; o.frequency.value = pitch;
      g.gain.setValueAtTime(0.05, audio.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + length);
      o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime + length);
    } catch { /* sound is optional */ }
  }

  // ---------- Talking ----------
  const boxEl = $('box'), replyEl = $('reply');
  function say(title, lines, agent = null) {
    talk = { lines, agent, i: 0, n: 0, clock: 0 };
    $('who').textContent = title; $('text').textContent = '';
    replyEl.hidden = !agent; boxEl.hidden = false; $('prompt').hidden = true;
  }
  function endTalk() { talk = null; boxEl.hidden = true; }
  function action() {
    if (talk) {
      const line = talk.lines[talk.i];
      if (talk.n < line.length) { talk.n = line.length; return; }
      talk.i += 1; talk.n = 0; talk.clock = 0; blip(520);
      if (talk.i >= talk.lines.length) endTalk();
      return;
    }
    if (!near || chatWith) return;
    blip(660);
    if (near.agent) {
      const a = near.agent, d = DATA.agents[a.id];
      a.seen = true;
      say(d.name, unread.has(a.id) ? ['I wrote you back, boss. Hit REPLY to read it.', ...d.lines] : d.lines, a);
    } else { const [title, ...lines] = DATA.things[near.id]; say(title, lines); }
  }
  boxEl.addEventListener('click', (e) => { if (e.target !== replyEl) action(); });
  $('act').addEventListener('pointerdown', (e) => { e.preventDefault(); action(); });
  $('prompt').addEventListener('click', action);

  // ---------- Chat ----------
  const chatEl = $('chat'), logEl = $('log'), inputEl = $('chatText'), sendEl = $('chatSend'), chatOpenEl = $('chatOpen');
  const unread = new Set();
  let messages = [], chatLast = agents.find((a) => DATA.agents[a.id].alert)?.id || agents[0].id;
  const seenIds = JSON.parse(localStorage.getItem('office_seen') || '{}');
  const tabs = new Map(agents.map(({ id }) => { const b = document.createElement('button'); b.type = 'button'; b.addEventListener('click', () => openChat(id)); $('chatTabs').append(b); return [id, b]; }));
  const title = (id) => DATA.agents[id].name.toLowerCase().replace(/^(qa|.)/, (c) => c.toUpperCase());
  const newest = (id) => messages.filter((m) => m.agent === id && m.author === 'agent').at(-1)?.id || 0;
  function showUnread() {
    chatOpenEl.textContent = unread.size ? `Chat (${unread.size})` : 'Chat';
    tabs.forEach((b, id) => { b.textContent = title(id) + (unread.has(id) ? ' (new)' : ''); b.className = id === chatWith ? 'cut on' : 'cut'; });
  }
  async function refreshChat() {
    try { messages = await chatApi.load(); } catch { return; }
    agents.forEach((a) => { if (newest(a.id) > (seenIds[a.id] || 0) && chatWith !== a.id) { if (!unread.has(a.id)) a.seen = false; unread.add(a.id); } });
    if (chatWith) showLog();
    showUnread();
  }
  function showLog(note) {
    const thread = messages.filter((m) => m.agent === chatWith);
    // Start with what the agent is saying in the office, so there is something to answer.
    const said = { body: DATA.agents[chatWith].lines.join(' '), author: 'agent' };
    logEl.replaceChildren(...[said, ...thread].map((m) => { const p = document.createElement('p'); p.textContent = m.body; if (m.author === 'owner') p.className = 'me'; return p; }));
    const small = document.createElement('small');
    small.textContent = note || (thread.at(-1)?.author === 'owner' ? 'Sent. To get an answer, say "check the office" in Claude Code.' : '');
    if (small.textContent) logEl.append(small);
    logEl.scrollTop = logEl.scrollHeight;
    if (newest(chatWith)) { seenIds[chatWith] = newest(chatWith); localStorage.setItem('office_seen', JSON.stringify(seenIds)); }
    unread.delete(chatWith);
    showUnread();
  }
  function openChat(id) { endTalk(); keys.clear(); chatWith = chatLast = id; $('chatWho').textContent = title(id); chatEl.hidden = false; showLog(); inputEl.focus(); refreshChat(); }
  function closeChat() { chatWith = null; chatEl.hidden = true; inputEl.blur(); showUnread(); }
  chatOpenEl.addEventListener('click', () => openChat(chatLast));
  replyEl.addEventListener('click', () => { if (talk?.agent) openChat(talk.agent.id); });
  $('chatClose').addEventListener('click', closeChat);
  $('chatForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = inputEl.value.trim(), to = chatWith;
    if (!body) return;
    sendEl.disabled = true;
    try { await chatApi.send(to, body); inputEl.value = ''; await refreshChat(); } catch { showLog('That did not send. Please try again.'); } finally { sendEl.disabled = false; inputEl.focus(); }
  });
  showUnread(); refreshChat(); setInterval(refreshChat, 30000);
  // Keeps the message box above a phone's keyboard.
  const fitChat = () => { const v = window.visualViewport; if (v) { document.documentElement.style.setProperty('--vv', `${v.height}px`); document.documentElement.style.setProperty('--vv-top', `${v.offsetTop}px`); } };
  window.visualViewport?.addEventListener('resize', fitChat); window.visualViewport?.addEventListener('scroll', fitChat); fitChat();

  // ---------- Every frame ----------
  const R = 0.32;
  const free = (x, z) => x > BOUNDS.x1 + R && x < BOUNDS.x2 - R && z > BOUNDS.z1 + R && z < BOUNDS.z2 - R && !world.solids.some((s) => x > s.x1 - R && x < s.x2 + R && z > s.z1 - R && z < s.z2 + R);
  function walk(dt) {
    let x = stick.x, y = stick.y;
    keys.forEach((k) => { if (DIRECTIONS[k]) { x += DIRECTIONS[k][0]; y += DIRECTIONS[k][1]; } });
    const push = talk || chatWith ? 0 : Math.min(1, Math.hypot(x, y));
    const want = push * (keys.has('Shift') || Math.hypot(stick.x, stick.y) > 0.92 ? 7.2 : 3.8);
    me.speed += Math.max(-26 * dt, Math.min(15 * dt, want - me.speed));
    // Turn quickly when slow, in a wider arc at a sprint
    const facing = me.angle, startX = me.x, startZ = me.z;
    if (push) { const most = (13 - me.speed * 0.85) * dt; me.angle += Math.max(-most, Math.min(most, turnTo(me.angle, orbit.yaw + Math.PI + Math.atan2(-x, y)) * ease(14, dt))); }
    me.turning += ((dt > 0 ? (me.angle - facing) / dt : 0) - me.turning) * ease(10, dt);
    if (me.speed > 0.05) {
      const step = me.speed * dt, nx = me.x + Math.sin(me.angle) * step, nz = me.z + Math.cos(me.angle) * step;
      if (free(nx, me.z)) me.x = nx;
      if (free(me.x, nz)) me.z = nz;
    }
    // Legs follow the ground really covered, so nobody runs on the spot against a desk
    me.pace = dt > 0 ? Math.hypot(me.x - startX, me.z - startZ) / dt : 0;
    // Let the camera drift around behind you, unless you just moved it yourself.
    orbit.idle += dt;
    if (push && orbit.idle > 1.2) orbit.yaw -= Math.max(-1, Math.min(1, x)) * dt * 1.15;
  }
  const wantEye = new THREE.Vector3(), wantLook = new THREE.Vector3();
  function film(dt) {
    if (talk?.agent) {
      // Just in front of your shoulder, close on whoever is talking.
      const a = talk.agent, dx = me.x - a.x, dz = me.z - a.z, d = Math.hypot(dx, dz) || 1, narrow = camera.aspect < 0.8;
      const side = narrow ? 0.45 : 0.75, back = narrow ? 0.1 : -0.2;
      wantEye.set(me.x + (dx / d) * back + (dz / d) * side, 1.72, me.z + (dz / d) * back - (dx / d) * side);
      wantLook.set(a.x + dx * 0.16, (a.model.focus || 1.24) - (narrow ? 0.24 : 0.12), a.z + dz * 0.16);
    } else {
      const flat = Math.cos(orbit.pitch), sx = Math.sin(orbit.yaw) * flat, sz = Math.cos(orbit.yaw) * flat, tall = 1.32;
      // Stop at the walls, except the south one, which is see-through from outside.
      let reach = orbit.distance;
      if (sx > 0) reach = Math.min(reach, (BOUNDS.x2 - 0.25 - me.x) / sx); else if (sx < 0) reach = Math.min(reach, (BOUNDS.x1 + 0.25 - me.x) / sx);
      if (sz < 0) reach = Math.min(reach, (BOUNDS.z1 + 0.3 - me.z) / sz);
      reach = Math.max(1.5, reach);
      wantEye.set(me.x + sx * reach, tall + 0.18 + Math.sin(orbit.pitch) * reach, me.z + sz * reach);
      wantLook.set(me.x, tall, me.z);
    }
    const k = ease(talk ? 4.5 : 9, dt);
    eye.lerp(wantEye, k); look.lerp(wantLook, ease(talk ? 5.5 : 12, dt));
    camera.position.copy(eye); camera.lookAt(look);
    // Widen the view a little at a sprint
    const lens = (camera.aspect < 0.8 ? 62 : 46) + Math.max(0, me.pace - 3.8) * 2;
    if (Math.abs(camera.fov - lens) > 0.05) { camera.fov += (lens - camera.fov) * ease(4, dt); camera.updateProjectionMatrix(); }
    const outside = eye.z > BOUNDS.z2 - 0.3;
    world.front.forEach((o) => { o.visible = !outside; });
  }
  const spot = new THREE.Vector3();
  function labels() {
    const narrow = innerWidth < 700, placed = [];
    [...agents].sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z)).forEach((a) => {
      const d = DATA.agents[a.id], far = Math.hypot(a.x - me.x, a.z - me.z);
      spot.set(a.x, a.model.height || 1.98, a.z).project(camera);
      const hide = Boolean(talk) || Boolean(chatWith) || spot.z > 1 || Math.abs(spot.x) > 1.05 || Math.abs(spot.y) > 1.05 || far > 15;
      a.tag.style.display = hide ? 'none' : '';
      if (hide) return;
      const waiting = messages.filter((m) => m.agent === a.id).at(-1)?.author === 'owner';
      const doing = unread.has(a.id) ? 'I wrote you back!' : waiting ? 'Got your message' : d.now;
      const alert = (d.alert || unread.has(a.id)) && !a.seen, key = `${doing}|${alert}`;
      if (a.shown !== key) {
        a.shown = key;
        const b = document.createElement('b'), s = document.createElement('span');
        b.textContent = title(a.id); s.textContent = doing || '';
        a.tag.replaceChildren(b, s); a.tag.classList.toggle('alert', alert);
      }
      const w = a.tag.offsetWidth, h = a.tag.offsetHeight, scale = Math.max(narrow ? 0.74 : 0.7, Math.min(1, 6.5 / Math.max(far, 1)));
      const left = Math.max(6, Math.min(innerWidth - w * scale - 6, ((spot.x + 1) / 2) * innerWidth - (w * scale) / 2));
      const top = ((1 - spot.y) / 2) * innerHeight - h * scale - 8;
      const covered = top < 4 || placed.some((p) => left < p.r && left + w * scale > p.l && top < p.b && top + h * scale > p.t);
      a.tag.style.visibility = covered ? 'hidden' : '';
      if (covered) return;
      placed.push({ l: left, r: left + w * scale, t: top, b: top + h * scale });
      a.tag.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px) scale(${scale.toFixed(3)})`;
    });
  }
  function nearby() {
    let best = null, least = Infinity;
    for (const s of spots) { const d = Math.hypot(s.x - me.x, s.z - me.z); if (d < s.reach && d < least) { least = d; best = s; } }
    if (best !== near) {
      near = best;
      if (near) $('promptText').textContent = near.agent ? `Talk to ${title(near.agent.id)}` : `Look at ${DATA.things[near.id][0].toLowerCase()}`;
    }
    $('prompt').hidden = !near || Boolean(talk) || Boolean(chatWith);
  }
  let last = performance.now(), slow = 0, frames = 0;
  function frame(now) {
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)), t = now / 1000; // The first frame can be stamped before "last"
    // Trade sharpness for smoothness on slower phones.
    if (++frames > 40 && now - last < 400) { slow += now - last > 34 ? 1 : -0.5; slow = Math.max(0, slow); if (slow > 50) { slow = 0; if (sharpness > 1) { sharpness = Math.max(1, sharpness - 0.5); resize(); } else night?.lighten(); } }
    last = now;
    walk(dt);
    rider.group.position.set(me.x, 0, me.z); rider.group.rotation.y = me.angle;
    if (talk?.agent) me.angle += turnTo(me.angle, Math.atan2(talk.agent.x - me.x, talk.agent.z - me.z)) * ease(8, dt);
    rider.animate(dt, me.pace, t, me.turning);
    agents.forEach((a) => {
      const dx = me.x - a.x, dz = me.z - a.z, close = Math.hypot(dx, dz) < 4.2;
      // Step aside when the camera would be inside them
      a.model.group.visible = Boolean(talk) || Math.hypot(eye.x - a.x, eye.z - a.z) > (NIGHT ? 1.5 : 0.8);
      a.model.animate(dt, t, { talking: talk?.agent === a && talk.n < talk.lines[talk.i].length, playerAngle: close ? Math.max(-1, Math.min(1, Math.atan2(dx, dz))) : null });
    });
    if (talk) {
      const line = talk.lines[talk.i];
      talk.clock += dt * 1000;
      while (talk.clock > 22 && talk.n < line.length) { talk.clock -= 22; talk.n += 1; if (talk.n % 4 === 0) blip(300 + (line.charCodeAt(talk.n) % 7) * 22, 0.035); }
      if (talk.n >= line.length) talk.clock = 0;
      if ($('text').textContent.length !== talk.n) $('text').textContent = line.slice(0, talk.n);
      $('more').style.visibility = talk.n >= line.length ? 'visible' : 'hidden';
    }
    world.tick(t); film(dt); nearby(); labels();
    if (night) night.render(); else renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  $('hud').textContent = `${DATA.riders.toLocaleString()} riders, ${DATA.updated}`;
  window.__office = { me, orbit, agents, spots, free, renderer, talking: () => Boolean(talk), near: () => near };
  say('RIDELINK HQ', [touch ? 'Welcome in, boss! Slide your left thumb to walk and your right thumb to look around.' : 'Welcome in, boss! Walk with the arrow keys or WASD. Hold Shift to run. Drag the mouse to look around.', touch ? 'Tap the green button to talk to someone. Chat is up top.' : 'Press Enter to talk to someone, or C to open chat.']);
  requestAnimationFrame(frame);
}
