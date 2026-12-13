import {
  createElement,
  Megaphone,
  SatelliteDish,
  Drum,
  AlertTriangle,
  Square,
  Volume2,
  VolumeX,
  FileAudio2,
  Play,
} from "lucide";
import { sound } from "./sound";
import type { Translator } from "./panels";

export function board(t: Translator) {
  const effects = [
    [Megaphone, t("Klaxon", "Air horn")],
    [SatelliteDish, t("Laser", "Laser")],
    [Drum, "Ba dum tss"],
    [AlertTriangle, "Buzzer"],
  ] as const;
  return `<div class="board">
 <div class="mixer"><button data-sound aria-label="${sound.on ? t("Couper le son", "Mute") : t("Activer le son", "Enable sound")}">${createElement(sound.on ? Volume2 : VolumeX).outerHTML}</button>
 <input aria-label="Volume" type="range" min="0" max="100" value="45"><output>45%</output>
 <button data-stop>${createElement(Square).outerHTML}Stop</button></div>
 <div class="effects">${effects.map(([icon, name], i) => `<button data-pad="${i}" aria-keyshortcuts="${i + 1}">${createElement(icon).outerHTML}<kbd>${i + 1}</kbd><span>${name}</span></button>`).join("")}</div>
 <div class="sample"><button data-import>${createElement(FileAudio2).outerHTML}${t("Importer un son", "Import a clip")}</button>
 <input hidden type="file" accept="audio/*"><button data-pad="4" hidden aria-label="${t("Lire mon extrait", "Play my clip")}">${createElement(Play).outerHTML}<kbd>5</kbd></button></div>
 <small role="status"></small></div>`;
}

// A short original bank of effects for the browser demo.
function effect(index: number, rate: number) {
  const duration = [1.15, 0.86, 1.52, 0.93][index];
  const data = new AudioBuffer({
    numberOfChannels: 1,
    length: Math.ceil(rate * duration),
    sampleRate: rate,
  });
  const pcm = data.getChannelData(0);
  const sin = (cycles: number) => Math.sin(cycles * Math.PI * 2);
  const square = (cycles: number) => Math.tanh(4 * sin(cycles));
  let previous = 0;
  for (let i = 0; i < pcm.length; i++) {
    const time = i / rate;
    const envelope = (age: number, length: number) =>
      Math.max(0, Math.min(1, age * 160, (length - age) * 19));
    let x = 0;
    if (index === 0) {
      const age = time < 0.235 ? time : time - 0.235;
      const phase = age - 0.004 * (1 - Math.exp(-age * 65));
      x =
        envelope(age, time < 0.235 ? 0.21 : 0.89) *
        (0.46 * square(371 * phase) + 0.32 * square(466 * phase) + 0.19 * sin(555 * phase));
    } else if (index === 1) {
      const age = time % 0.28;
      x =
        envelope(age, 0.28) * Math.exp(-age * 11) * sin(104 * (1 - Math.exp(-age * 21)) + 88 * age);
    } else if (index === 2) {
      const noise = Math.random() * 2 - 1;
      const hiss = (noise - previous) * 0.5;
      previous = noise;
      const age = time < 0.19 ? time : time - 0.19;
      x =
        envelope(age, 0.33) *
        Math.exp(-age * 14) *
        (sin((time < 0.19 ? 164 : 111) * age + 2 * (1 - Math.exp(-age * 40))) + 0.36 * noise);
      if (time > 0.47) x += envelope(time - 0.47, 1.04) * hiss * Math.exp(-3 * (time - 0.47));
    } else {
      x = envelope(time % 0.47, 0.42) * (0.51 * square(112 * time) + 0.36 * square(118 * time));
    }
    pcm[i] = x;
  }
  return data;
}

export function initBoard(el: HTMLElement, t: Translator, signal: AbortSignal) {
  const pads = [...el.querySelectorAll<HTMLButtonElement>("[data-pad]")];
  const volume = el.querySelector<HTMLInputElement>("[type=range]")!;
  const status = el.querySelector<HTMLElement>("[role=status]")!;
  const file = el.querySelector<HTMLInputElement>("[type=file]")!;
  const load = el.querySelector<HTMLButtonElement>("[data-import]")!;
  const idle = () => {
    status.textContent = sound.on
      ? t("Choisis un effet ou appuie sur 1 à 4.", "Click an effect or press keys 1 to 4.")
      : t("Active le son pour essayer.", "Enable sound to try it.");
  };
  let ctx: AudioContext | undefined;
  let master: GainNode;
  let current: AudioBufferSourceNode | undefined;
  const bank: AudioBuffer[] = [];
  function audio() {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.connect(ctx.destination);
      master.gain.value = volume.valueAsNumber * 0.002;
    }
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    return ctx;
  }
  function stop() {
    current?.stop();
    current = undefined;
    pads.forEach((p) => p.classList.remove("playing"));
    idle();
  }
  idle();
  volume.oninput = () => {
    el.querySelector("output")!.textContent = volume.value + "%";
    if (ctx) master.gain.setTargetAtTime(volume.valueAsNumber * 0.002, ctx.currentTime, 0.012);
  };
  el.querySelector<HTMLButtonElement>("[data-stop]")!.onclick = stop;
  el.querySelector("[data-sound]")!.addEventListener("soundchange", stop);
  load.onclick = () => file.click();
  file.onchange = async () => {
    const clip = file.files?.[0];
    if (!clip) return;
    file.value = "";
    if (clip.size > 8 * 1024 * 1024) {
      status.textContent = t("Choisis un extrait de 8 Mo maximum.", "Choose a clip up to 8 MB.");
      return;
    }
    load.disabled = true;
    try {
      const buffer = await audio().decodeAudioData(await clip.arrayBuffer());
      if (signal.aborted) return;
      bank[4] = buffer;
      load.lastChild!.textContent = clip.name;
      pads[4].hidden = false;
      status.textContent = t(
        "Touche 5 · Extrait local, 15 secondes max.",
        "Key 5 · Local clip, 15 seconds max.",
      );
    } catch {
      status.textContent = t("Format audio illisible.", "Unsupported audio file.");
    } finally {
      load.disabled = false;
    }
  };
  pads.forEach(
    (pad, i) =>
      (pad.onclick = () => {
        stop();
        if (!sound.on || pad.hidden) return;
        const context = audio();
        const source = context.createBufferSource();
        source.buffer = bank[i] ??= effect(i, context.sampleRate);
        source.connect(master);
        current = source;
        pad.classList.add("playing");
        status.textContent =
          "▶  " + (i === 4 ? load.textContent : pad.querySelector("span")!.textContent);
        source.onended = () => {
          if (current === source) {
            current = undefined;
            stop();
          }
        };
        source.start(0, 0, Math.min(15, source.buffer.duration));
      }),
  );
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const key = /^(Digit|Numpad)([1-5])$/.exec(e.code);
      if (key) pads[Number(key[2]) - 1].click();
      if (e.key === "Escape") stop();
    },
    { signal },
  );
  signal.addEventListener(
    "abort",
    () => {
      stop();
      void ctx?.close();
    },
    { once: true },
  );
}
