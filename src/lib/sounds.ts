// Donation alerts use locally generated WAV files served from this origin.
// Mixkit preview files were not redistributed because that license forbids
// shipping the raw sound files with source code.

export const DONATION_SOUND_ASSETS = {
  coin: "/sounds/coin.wav",
  coins: "/sounds/coins.wav",
  cashRegister: "/sounds/cash-register.wav",
  success: "/sounds/success.wav",
  levelUp: "/sounds/level-up.wav",
  jackpot: "/sounds/jackpot.wav",
  fanfare: "/sounds/fanfare.wav",
  celebration: "/sounds/celebration.wav",
} as const;

export type DonationSoundStatus = {
  initialized: boolean;
  loaded: boolean;
  failed: boolean;
  error: string | null;
};

const audioContextRef = { current: null as AudioContext | null };
const audioBuffers: Map<string, AudioBuffer> = new Map();

let initialized = false;
let loadFailed = false;
let loadError: string | null = null;

const getVolumeMultiplier = (): number => {
  try {
    const saved = localStorage.getItem("donation-sound-volume");
    return saved ? parseFloat(saved) : 0.3;
  } catch {
    return 0.3;
  }
};

const getAudioContextConstructor = (): typeof AudioContext => {
  const webkitAudioContext = (
    window as Window & { webkitAudioContext?: typeof AudioContext }
  ).webkitAudioContext;
  const Ctor = window.AudioContext || webkitAudioContext;
  if (!Ctor) {
    throw new Error("Web Audio API is not available in this browser.");
  }
  return Ctor;
};

const getAudioContext = (): AudioContext => {
  if (!audioContextRef.current) {
    const Ctor = getAudioContextConstructor();
    audioContextRef.current = new Ctor();
  }
  return audioContextRef.current;
};

const loadSound = async (name: string, url: string): Promise<void> => {
  const ctx = getAudioContext();
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load sound ${name}: HTTP ${response.status}`);
  }
  const arrayBuffer = await response.arrayBuffer();
  const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
  audioBuffers.set(name, audioBuffer);
};

const initSounds = async () => {
  const ctx = getAudioContext();
  if (ctx.state === "suspended") {
    await ctx.resume();
  }

  const results = await Promise.allSettled(
    Object.entries(DONATION_SOUND_ASSETS).map(([name, url]) => loadSound(name, url)),
  );

  const failures = results.filter((result) => result.status === "rejected");
  loadFailed = failures.length > 0 || audioBuffers.size === 0;
  loadError = loadFailed
    ? "Donation sounds could not be loaded. A fallback tone will play after you interact with the volume control."
    : null;
};

const playBuffer = (name: string, baseVolume: number = 1, delay: number = 0) => {
  const buffer = audioBuffers.get(name);
  if (!buffer) return false;

  const volumeMultiplier = getVolumeMultiplier();
  if (volumeMultiplier === 0) return true;

  const ctx = getAudioContext();
  const source = ctx.createBufferSource();
  const gainNode = ctx.createGain();

  source.buffer = buffer;
  gainNode.gain.value = baseVolume * volumeMultiplier;

  source.connect(gainNode);
  gainNode.connect(ctx.destination);
  source.start(ctx.currentTime + delay);
  return true;
};

const playSynthCoin = (ctx: AudioContext) => {
  const now = ctx.currentTime;
  for (let i = 0; i < 3; i++) {
    const delay = i * 0.06;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(2500 + Math.random() * 1000, now + delay);
    osc.frequency.exponentialRampToValueAtTime(1200, now + delay + 0.1);

    gain.gain.setValueAtTime(0.1, now + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + delay);
    osc.stop(now + delay + 0.2);
  }
};

const playSynthCashRegister = (ctx: AudioContext) => {
  const now = ctx.currentTime;

  const bell = ctx.createOscillator();
  const bellGain = ctx.createGain();
  bell.type = "sine";
  bell.frequency.setValueAtTime(2000, now);
  bellGain.gain.setValueAtTime(0.15, now);
  bellGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
  bell.connect(bellGain);
  bellGain.connect(ctx.destination);
  bell.start(now);
  bell.stop(now + 0.6);

  const bell2 = ctx.createOscillator();
  const bellGain2 = ctx.createGain();
  bell2.type = "sine";
  bell2.frequency.setValueAtTime(4000, now);
  bellGain2.gain.setValueAtTime(0.08, now);
  bellGain2.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
  bell2.connect(bellGain2);
  bellGain2.connect(ctx.destination);
  bell2.start(now);
  bell2.stop(now + 0.4);
};

const playTier1Sound = () => {
  if (!playBuffer("coin", 0.25)) {
    playSynthCoin(getAudioContext());
  }
};

const playTier2Sound = () => {
  if (!playBuffer("cashRegister", 0.3)) {
    playSynthCashRegister(getAudioContext());
  }
};

const playTier3Sound = () => {
  if (audioBuffers.has("success")) {
    playBuffer("success", 0.3);
    playBuffer("coins", 0.2, 0.2);
  } else {
    playSynthCashRegister(getAudioContext());
  }
};

const playTier4Sound = () => {
  if (!playBuffer("levelUp", 0.35)) {
    playSynthCashRegister(getAudioContext());
  }
};

const playTier5Sound = () => {
  if (audioBuffers.has("jackpot")) {
    playBuffer("jackpot", 0.4);
    playBuffer("coins", 0.15, 0.3);
  } else if (!playBuffer("fanfare", 0.4)) {
    playSynthCashRegister(getAudioContext());
  }
};

export const playGoalSound = () => {
  if (audioBuffers.has("celebration")) {
    playBuffer("celebration", 0.4);
    playBuffer("fanfare", 0.25, 0.5);
  } else if (!playBuffer("jackpot", 0.4)) {
    playSynthCashRegister(getAudioContext());
  }
};

const ensureInitialized = async () => {
  if (initialized && !loadFailed) {
    return;
  }
  initialized = true;
  await initSounds();
};

export const getDonationSoundStatus = (): DonationSoundStatus => ({
  initialized,
  loaded: audioBuffers.size > 0 && !loadFailed,
  failed: loadFailed,
  error: loadError,
});

export const playDonationSound = async (amount: number) => {
  if (amount < 10) return;

  try {
    await ensureInitialized();

    const ctx = getAudioContext();
    if (ctx.state === "suspended") {
      await ctx.resume();
    }

    if (amount >= 1000) {
      playTier5Sound();
    } else if (amount >= 500) {
      playTier4Sound();
    } else if (amount >= 200) {
      playTier3Sound();
    } else if (amount >= 100) {
      playTier2Sound();
    } else {
      playTier1Sound();
    }
  } catch (e) {
    loadFailed = true;
    loadError =
      "Donation sounds could not be loaded. A fallback tone will play after you interact with the volume control.";
    console.error("Failed to play sound:", e);
  }
};

export const initDonationSounds = ensureInitialized;
