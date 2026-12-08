import { trackHand } from './hand-pose.mjs';

const VISION_VERSION = '0.10.22-rc.20250304';
const VISION_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@' + VISION_VERSION;
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const ANALYSIS_INTERVAL_MS = 34;

async function loadModel() {
  const { FilesetResolver, HandLandmarker } = await import(VISION_CDN + '/vision_bundle.mjs');
  const files = await FilesetResolver.forVisionTasks(VISION_CDN + '/wasm');
  return HandLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: MODEL_URL, delegate: 'CPU' },
    runningMode: 'VIDEO',
    numHands: 1,
    minHandDetectionConfidence: 0.5,
  });
}

// Owns the stream and frame loop. The app only receives hand positions and state changes.
export function createCamera(video, { onPhase, onHand, onError }) {
  let stream = null;
  let modelPromise = null;
  let frame;
  let generation = 0;
  let hand = null;
  let lastVideoTime = -1;
  let lastAnalysisAt = 0;
  let phase = 'off';

  function setPhase(next) {
    phase = next;
    onPhase(next);
  }

  function stop() {
    generation++;
    cancelAnimationFrame(frame);
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
    video.srcObject = null;
    hand = null;
    lastVideoTime = -1;
    lastAnalysisAt = 0;
    setPhase('off');
  }

  function analyzeFrame(model, timestamp) {
    if (phase !== 'active') return;
    try {
      if (
        video.readyState >= 2 &&
        video.currentTime !== lastVideoTime &&
        timestamp - lastAnalysisAt > ANALYSIS_INTERVAL_MS
      ) {
        lastAnalysisAt = timestamp;
        lastVideoTime = video.currentTime;
        const landmarks = model.detectForVideo(video, timestamp).landmarks?.[0];
        const previous = hand;
        hand = trackHand(previous, landmarks, timestamp, video.videoWidth / video.videoHeight || 1);
        if (previous !== hand) onHand(hand, previous);
      }
    } catch (error) {
      stop();
      onError(error, 'tracking');
      return;
    }
    frame = requestAnimationFrame((next) => analyzeFrame(model, next));
  }

  async function start() {
    if (phase !== 'off') return;
    if (!navigator.mediaDevices?.getUserMedia) {
      onError(null, 'unsupported');
      return;
    }
    const attempt = ++generation;
    setPhase('permission');
    try {
      const candidate = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      if (attempt !== generation) {
        candidate.getTracks().forEach((track) => track.stop());
        return;
      }
      stream = candidate;
      video.srcObject = stream;
      await video.play();
      if (attempt !== generation) return;
      setPhase('loading');
      modelPromise ??= loadModel().catch((error) => {
        modelPromise = null;
        throw error;
      });
      const model = await modelPromise;
      if (attempt !== generation) return;
      setPhase('active');
      frame = requestAnimationFrame((timestamp) => analyzeFrame(model, timestamp));
    } catch (error) {
      if (attempt !== generation) return;
      stop();
      onError(error, 'startup');
    }
  }

  return {
    start,
    stop,
    get phase() {
      return phase;
    },
  };
}
