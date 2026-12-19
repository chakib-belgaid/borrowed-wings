// Device speech is opt-in. Never use a remote voice when the local list is
// empty, including while the browser is still populating it.
export function englishVoice(voices: SpeechSynthesisVoice[]) {
  const local = voices.filter((v) => v.localService && /^en(?:[-_]|$)/i.test(v.lang));
  return (
    local.find((v) => v.default) ??
    local.find((v) => /premium|enhanced|natural/i.test(v.name)) ??
    local[0]
  );
}

export function reader(button: HTMLButtonElement, duck: (active: boolean) => void) {
  const synth = window.speechSynthesis;
  const label = button.querySelector("span");
  let voice: SpeechSynthesisVoice | undefined;
  let active: SpeechSynthesisUtterance | undefined;
  let enabled = false,
    failed = false,
    passage = "";
  function paint() {
    button.hidden = !passage || !synth;
    button.setAttribute("aria-pressed", String(enabled));
    button.disabled = !voice;
    if (label)
      label.textContent = failed
        ? "Try voice again"
        : !voice
          ? "No English voice"
          : enabled
            ? "Voice on"
            : "Read aloud";
    button.title = voice
      ? "Read each page with an English voice on this device"
      : "An installed English voice is required.";
  }
  function stop() {
    if (!active) return;
    const previous = active;
    active = undefined;
    previous.onend = previous.onerror = null;
    synth.cancel();
    duck(false);
  }
  function speak() {
    stop();
    if (!passage || !enabled || !voice) return;
    const line = new SpeechSynthesisUtterance(passage);
    line.voice = voice;
    line.lang = voice.lang;
    line.rate = 0.91;
    line.pitch = 0.98;
    active = line;
    const finish = (error: boolean) => {
      if (active !== line) return;
      active = undefined;
      duck(false);
      if (error) {
        enabled = false;
        failed = true;
        paint();
      }
    };
    line.onstart = () => {
      if (active === line) duck(true);
    };
    line.onend = () => finish(false);
    line.onerror = () => finish(true);
    try {
      synth.speak(line);
    } catch {
      finish(true);
    }
  }
  const refresh = () => {
    voice = englishVoice(synth.getVoices());
    if (!voice) {
      enabled = false;
      stop();
    }
    paint();
  };
  if (synth && typeof SpeechSynthesisUtterance !== "undefined") {
    synth.addEventListener("voiceschanged", refresh);
    refresh();
  } else button.hidden = true;
  return {
    get speaking() {
      return active !== undefined;
    },
    toggle() {
      if (!voice) return;
      enabled = !enabled;
      failed = false;
      paint();
      speak();
    },
    page(next: string) {
      if (next === passage) return;
      passage = next;
      paint();
      speak();
    },
    mute() {
      enabled = false;
      stop();
      paint();
    },
    stop,
  };
}
