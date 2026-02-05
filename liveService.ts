import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";
import { LegalMode, Sender } from "../types";
import { MODE_SYSTEM_INSTRUCTIONS } from "../constants";

const apiKey = process.env.API_KEY;
if (!apiKey) {
  console.error("API_KEY is not defined.");
}

const ai = new GoogleGenAI({ apiKey: apiKey || '' });

// Audio Contexts
let inputAudioContext: AudioContext | null = null;
let outputAudioContext: AudioContext | null = null;
let inputSource: MediaStreamAudioSourceNode | null = null;
let processor: ScriptProcessorNode | null = null;
let currentSessionPromise: Promise<any> | null = null;
let activeStream: MediaStream | null = null;

// Playback State
let nextStartTime = 0;
const sources = new Set<AudioBufferSourceNode>();

// PCM Helpers
function floatTo16BitPCM(input: Float32Array) {
  const output = new Int16Array(input.length);
  for (let i = 0; i < input.length; i++) {
    const s = Math.max(-1, Math.min(1, input[i]));
    output[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
  }
  return output;
}

function base64ToUint8Array(base64: string) {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext
): Promise<AudioBuffer> {
  const sampleRate = 24000;
  const numChannels = 1;
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  const channelData = buffer.getChannelData(0);
  
  for (let i = 0; i < frameCount; i++) {
    channelData[i] = dataInt16[i] / 32768.0;
  }
  return buffer;
}

export const connectLiveSession = async (
  mode: LegalMode, 
  onStatusChange: (status: string) => void,
  onTranscript: (text: string, sender: Sender, isFinal: boolean) => void
) => {
  try {
    onStatusChange("Connecting to Neural Core...");
    
    // 1. Setup Audio
    inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
    outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    
    activeStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    
    // 2. Setup Live Connection
    const modelId = 'gemini-2.5-flash-native-audio-preview-12-2025';
    
    // Choose voice based on mode
    let voiceName = 'Kore'; // Default authoritative
    if (mode === LegalMode.Argument) voiceName = 'Fenrir'; // Aggressive/Deep
    if (mode === LegalMode.General) voiceName = 'Puck'; // Clear/Helpful

    currentSessionPromise = ai.live.connect({
      model: modelId,
      config: {
        responseModalities: [Modality.AUDIO],
        inputAudioTranscription: { model: modelId },
        outputAudioTranscription: { model: modelId },
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName } },
        },
        systemInstruction: MODE_SYSTEM_INSTRUCTIONS[mode],
      },
      callbacks: {
        onopen: () => {
          onStatusChange("Connected");
          startMicrophoneStream();
        },
        onmessage: async (message: LiveServerMessage) => {
          // Play Audio
          const audioData = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
          if (audioData && outputAudioContext) {
             const bytes = base64ToUint8Array(audioData);
             const buffer = await decodeAudioData(bytes, outputAudioContext);
             
             nextStartTime = Math.max(outputAudioContext.currentTime, nextStartTime);
             const source = outputAudioContext.createBufferSource();
             source.buffer = buffer;
             source.connect(outputAudioContext.destination);
             source.start(nextStartTime);
             nextStartTime += buffer.duration;
             sources.add(source);
             source.onended = () => sources.delete(source);
          }

          // Handle Transcriptions
          if (message.serverContent?.outputTranscription?.text) {
             onTranscript(message.serverContent.outputTranscription.text, Sender.Bot, false);
          }
          
          if (message.serverContent?.inputTranscription?.text) {
             onTranscript(message.serverContent.inputTranscription.text, Sender.User, false);
          }

          // Handle Interruption Logic
          if (message.serverContent?.interrupted && mode !== LegalMode.Argument) {
             sources.forEach(s => s.stop());
             sources.clear();
             nextStartTime = 0;
          }
        },
        onclose: () => {
          onStatusChange("Disconnected");
        },
        onerror: (err) => {
          console.error(err);
          onStatusChange("Error");
        }
      }
    });

  } catch (e) {
    console.error("Live Session Error", e);
    onStatusChange("Connection Failed");
  }
};

function startMicrophoneStream() {
  if (!inputAudioContext || !activeStream || !currentSessionPromise) return;

  inputSource = inputAudioContext.createMediaStreamSource(activeStream);
  processor = inputAudioContext.createScriptProcessor(4096, 1, 1);

  processor.onaudioprocess = (e) => {
    const inputData = e.inputBuffer.getChannelData(0);
    const pcmData = floatTo16BitPCM(inputData);
    
    let binary = '';
    const bytes = new Uint8Array(pcmData.buffer);
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    const base64 = btoa(binary);

    currentSessionPromise?.then(session => {
        session.sendRealtimeInput({
            media: {
                mimeType: 'audio/pcm;rate=16000',
                data: base64
            }
        });
    });
  };

  inputSource.connect(processor);
  processor.connect(inputAudioContext.destination);
}

export const disconnectLiveSession = () => {
  if (processor && inputSource) {
    processor.disconnect();
    inputSource.disconnect();
  }
  if (activeStream) {
    activeStream.getTracks().forEach(track => track.stop());
  }
  if (inputAudioContext) inputAudioContext.close();
  if (outputAudioContext) outputAudioContext.close();
  
  currentSessionPromise?.then(session => {
      // session.close() if available
  });

  inputAudioContext = null;
  outputAudioContext = null;
  activeStream = null;
  nextStartTime = 0;
  sources.clear();
};