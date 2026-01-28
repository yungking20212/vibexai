
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { GeminiService } from '../services/geminiService';
import { VideoResult, AIStatus, PostFX } from '../types';

interface VideoStudioProps {
  initialImage: string | null;
  history: VideoResult[];
  onVideoGenerated: (url: string, stabilized: boolean, videoRef?: any) => void;
}

const INITIAL_FX: PostFX = {
  brightness: 100,
  contrast: 100,
  saturate: 100,
  blur: 0,
  sepia: 0,
  vignette: 0,
  hueRotate: 0,
};

const PRESET_PROMPTS = [
  { id: 'drone', label: 'Cinematic Drone Shot', prompt: 'A wide cinematic drone shot soaring over a lush tropical island at sunset, 4k, cinematic lighting, ultra-detailed' },
  { id: 'montage', label: 'Fast-Paced Montage', prompt: 'A high-energy, fast-paced montage of urban parkour in a neon-lit city, glitch transitions, dynamic camera movement' },
  { id: 'macro', label: 'Slow-Motion Macro', prompt: 'Slow-motion macro cinematography of a single dewdrop falling onto a vibrant flower petal, ripples of light, 8k resolution' },
  { id: 'vintage', label: 'Vintage Film', prompt: 'Grainy 16mm vintage film aesthetic, a nostalgic summer memory at a dusty carnival, light leaks, warm sepia tones' },
  { id: 'cyber', label: 'Cyberpunk Street', prompt: 'First-person view walking through a cyberpunk street market, holographic advertisements, wet pavement reflections, heavy atmosphere' },
  { id: 'nebula', label: 'Space Fly-through', prompt: 'A hypnotic fly-through deep into a glowing purple and gold nebula, sparkling star clusters, cosmic scale' },
  { id: 'forest', label: 'Magical Forest Walkthrough', prompt: 'A first-person immersive walkthrough of an enchanted magical forest, bioluminescent flora, shimmering spirits, and soft moonlight' },
  { id: 'scifi', label: 'Sci-Fi City Escape', prompt: 'A frantic high-speed escape through a sprawling futuristic sci-fi metropolis, neon lights, flying crafts, and cinematic motion blur' },
  { id: 'fluid', label: 'Abstract Fluid Art', prompt: 'Ethereal macro visuals of swirling iridescent liquid pigments, vibrant neon colors mixing in slow motion, abstract fluid patterns' },
];

const SFX_LIBRARY = [
  { id: 'swoosh', label: 'Swoosh', url: 'https://www.soundjay.com/misc/sounds/swoosh-1.mp3' },
  { id: 'pop', label: 'Pop', url: 'https://www.soundjay.com/buttons/sounds/button-3.mp3' },
  { id: 'ambient', label: 'Ambient Hum', url: 'https://www.soundjay.com/mechanical/sounds/space-ship-atmosphere-1.mp3' },
  { id: 'glitch', label: 'Glitch', url: 'https://www.soundjay.com/misc/sounds/glitch-1.mp3' },
  { id: 'success', label: 'Success Chime', url: 'https://www.soundjay.com/communication/sounds/digital-bell-1.mp3' },
];

const VideoStudio: React.FC<VideoStudioProps> = ({ initialImage, history, onVideoGenerated }) => {
  const [prompt, setPrompt] = useState("");
  const [status, setStatus] = useState(AIStatus.IDLE);
  const [statusMsg, setStatusMsg] = useState("");
  const [selectedVideo, setSelectedVideo] = useState<VideoResult | null>(history[0] || null);
  const [fx, setFx] = useState<PostFX>(INITIAL_FX);
  const [selectedSfx, setSelectedSfx] = useState<string | null>(null);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  const handleGenerate = async () => {
    if (!prompt) return;
    if (window.aistudio && !(await window.aistudio.hasSelectedApiKey())) {
      await window.aistudio.openSelectKey();
    }
    setStatus(AIStatus.GENERATING_VIDEO);
    try {
      const result = await GeminiService.generateVideo(prompt, initialImage || undefined, (msg) => setStatusMsg(msg));
      onVideoGenerated(result.url, result.stabilized, result.videoRef);
      setPrompt("");
      setStatus(AIStatus.IDLE);
      setStatusMsg("");
    } catch (error) {
      console.error(error);
      setStatus(AIStatus.ERROR);
      setStatusMsg("Synthesis Limit Reached. Retrying...");
      // Auto-reset state after a moment if error persists
      setTimeout(() => {
        if (status === AIStatus.ERROR) setStatus(AIStatus.IDLE);
      }, 3000);
    }
  };

  const handleReprocess = async () => {
    const videoToProcess = selectedVideo || history[0];
    if (!videoToProcess?.videoRef) {
      alert("Source video meta-data not found. Only new generations can be re-rendered.");
      return;
    }

    if (window.aistudio && !(await window.aistudio.hasSelectedApiKey())) {
      await window.aistudio.openSelectKey();
    }

    setStatus(AIStatus.GENERATING_VIDEO);
    
    const fxPromptParts = [];
    if (fx.brightness !== 100) fxPromptParts.push(`${fx.brightness}% exposure`);
    if (fx.contrast !== 100) fxPromptParts.push(`${fx.contrast}% contrast`);
    if (fx.saturate !== 100) fxPromptParts.push(`${fx.saturate}% color saturation`);
    if (fx.sepia > 0) fxPromptParts.push(`${fx.sepia}% sepia filter`);
    if (fx.blur > 0) fxPromptParts.push(`cinematic motion blur`);
    if (fx.vignette > 0) fxPromptParts.push(`heavy vignette around corners`);
    
    const fxPrompt = fxPromptParts.length > 0 
      ? `Apply: ${fxPromptParts.join(', ')}. Create a new version with these permanent color grades.` 
      : "Rerender this video with enhanced cinematic clarity.";

    try {
      const result = await GeminiService.reprocessVideo(videoToProcess.videoRef, fxPrompt, (msg) => setStatusMsg(msg));
      onVideoGenerated(result.url, false, result.videoRef);
      setStatus(AIStatus.IDLE);
      setStatusMsg("");
      setFx(INITIAL_FX);
    } catch (error) {
      console.error(error);
      setStatus(AIStatus.ERROR);
      setStatusMsg("Neural Rerender Failed.");
    }
  };

  const videoFilterStyle = useMemo(() => ({
    filter: `brightness(${fx.brightness}%) contrast(${fx.contrast}%) saturate(${fx.saturate}%) blur(${fx.blur}px) sepia(${fx.sepia}%) hue-rotate(${fx.hueRotate}deg)`,
  }), [fx]);

  const updateFx = (key: keyof PostFX, val: number) => {
    setFx(prev => ({ ...prev, [key]: val }));
  };

  const handleSfxUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setSelectedSfx(url);
    }
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onPlay = () => {
      if (audioRef.current && selectedSfx) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(() => {});
      }
    };

    const onPause = () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };

    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    return () => {
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
    };
  }, [selectedSfx]);

  const isReprocessDisabled = status === AIStatus.GENERATING_VIDEO || (!selectedVideo && history.length === 0) || (selectedVideo && !selectedVideo.videoRef);

  return (
    <div className="w-full max-w-7xl mx-auto flex flex-col gap-10 animate-in fade-in duration-500">
      <div className="grid lg:grid-cols-12 gap-10">
        
        {/* Left Col: Controls */}
        <div className="lg:col-span-4 space-y-8">
          {/* Generation Panel */}
          <div className="glass rounded-[2rem] p-8 border border-slate-800 space-y-6 relative overflow-hidden">
            {status === AIStatus.ERROR && (
              <div className="absolute inset-0 bg-rose-600/10 backdrop-blur-sm z-50 flex flex-col items-center justify-center p-6 text-center">
                <p className="text-rose-400 font-black uppercase tracking-widest text-[10px] mb-2">Neural Link Interrupted</p>
                <p className="text-white text-xs font-bold leading-relaxed">{statusMsg}</p>
                <button onClick={() => setStatus(AIStatus.IDLE)} className="mt-4 px-4 py-2 bg-rose-500 rounded-lg text-[10px] font-black uppercase">Dismiss</button>
              </div>
            )}

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-orange-500/10 text-orange-500 flex items-center justify-center rounded-xl">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
              </div>
              <h2 className="text-xl font-black text-white uppercase tracking-tight">VEO Studio</h2>
            </div>

            <div className="space-y-6">
              <div className="space-y-3">
                <div className="flex justify-between items-center px-1">
                  <label className="text-[11px] font-black text-slate-500 uppercase tracking-widest">Primary Prompt</label>
                  <span className="text-[9px] text-orange-500 font-bold uppercase tracking-widest">AI Synthesis</span>
                </div>
                <textarea 
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  className="w-full glass-input rounded-2xl p-5 text-xs font-bold text-slate-200 h-32 outline-none leading-relaxed focus:ring-orange-500/50"
                  placeholder="Describe content & motion. e.g., 'A high-speed kinetic pan through a digital circuit board with electric pulses'..."
                />
                <p className="text-[9px] text-slate-600 font-medium px-2 italic">Be descriptive about camera movements and atmospheric lighting for best results.</p>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between px-1">
                  <label className="text-[11px] font-black text-slate-500 uppercase tracking-widest">Style Presets</label>
                  <span className="text-[9px] font-bold text-slate-600 uppercase">Click to Load</span>
                </div>
                <div className="grid grid-cols-2 gap-2 max-h-[160px] overflow-y-auto pr-1 custom-scrollbar">
                  {PRESET_PROMPTS.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => setPrompt(item.prompt)}
                      className={`px-3 py-2.5 bg-slate-900 border text-[9px] font-black uppercase tracking-widest transition-all rounded-xl text-left flex flex-col justify-center gap-1
                        ${prompt === item.prompt 
                          ? 'border-orange-500/60 text-orange-400 bg-orange-500/5 shadow-[0_0_15px_rgba(249,115,22,0.1)]' 
                          : 'border-slate-800 text-slate-500 hover:border-slate-600 hover:text-slate-300'}`}
                    >
                      <span className="truncate">{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <button 
                onClick={handleGenerate}
                disabled={status === AIStatus.GENERATING_VIDEO || !prompt}
                className="w-full py-5 bg-white text-black rounded-2xl font-black uppercase tracking-widest text-xs hover:scale-[1.02] active:scale-95 transition-all shadow-xl shadow-white/5 disabled:opacity-20"
              >
                {status === AIStatus.GENERATING_VIDEO ? 'Synthesizing...' : 'Initiate Neural Render'}
              </button>
            </div>
          </div>

          {/* Audio Mixing Desk */}
          <div className="glass rounded-[2rem] p-8 border border-slate-800 space-y-6">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-[11px] font-black text-emerald-400 uppercase tracking-widest flex items-center gap-2">
                <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                Audio Layering
              </h3>
              {selectedSfx && (
                <button onClick={() => setSelectedSfx(null)} className="text-[9px] font-bold text-slate-600 hover:text-rose-400 uppercase">Clear</button>
              )}
            </div>

            <div className="space-y-6">
              <div className="grid grid-cols-3 gap-3">
                {SFX_LIBRARY.map((sfx) => (
                  <button
                    key={sfx.id}
                    onClick={() => {
                      setSelectedSfx(sfx.url);
                      const a = new Audio(sfx.url);
                      a.volume = 0.5;
                      a.play();
                    }}
                    className={`p-3 rounded-2xl border flex flex-col items-center gap-2 transition-all ${selectedSfx === sfx.url ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400' : 'bg-slate-900 border-slate-800 text-slate-500 hover:border-slate-700'}`}
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /></svg>
                    <span className="text-[8px] font-black uppercase truncate w-full text-center">{sfx.label}</span>
                  </button>
                ))}
              </div>

              <div className="pt-4 border-t border-slate-800">
                <input type="file" accept="audio/*" onChange={handleSfxUpload} id="sfx-upload" className="hidden" />
                <label htmlFor="sfx-upload" className="w-full py-3 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[10px] font-black text-slate-400 uppercase tracking-widest rounded-xl transition-all cursor-pointer flex items-center justify-center gap-3">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" /></svg>
                  Custom SFX
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Right Col: Preview & History */}
        <div className="lg:col-span-8 space-y-8">
          <div className="relative glass rounded-[3rem] overflow-hidden border-8 border-slate-900 shadow-2xl aspect-video flex items-center justify-center bg-black group">
            {selectedVideo || history[0] ? (
              <>
                <video 
                  ref={videoRef}
                  key={selectedVideo?.url || history[0]?.url}
                  src={selectedVideo?.url || history[0]?.url} 
                  controls 
                  autoPlay
                  className="w-full h-full object-contain transition-all"
                  style={videoFilterStyle}
                />
                <audio ref={audioRef} src={selectedSfx || ''} hidden />
                <div 
                  className="absolute inset-0 pointer-events-none transition-opacity duration-300"
                  style={{ 
                    background: `radial-gradient(circle, transparent 40%, rgba(0,0,0,${fx.vignette / 100}) 100%)`,
                    opacity: fx.vignette > 0 ? 1 : 0
                  }}
                ></div>
              </>
            ) : (
              <div className="text-center space-y-4">
                <div className="w-20 h-20 bg-slate-900 rounded-full flex items-center justify-center mx-auto text-slate-700">
                  <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                </div>
                <p className="text-xs font-black text-slate-600 uppercase tracking-[0.3em]">No Media Rendered</p>
              </div>
            )}
            
            <div className="absolute top-6 left-6 flex flex-col gap-3">
              <span className="bg-black/60 backdrop-blur-xl border border-white/10 px-4 py-2 rounded-full text-[10px] font-black text-slate-300 uppercase tracking-widest w-fit">
                Real-time Studio Preview
              </span>
              {selectedSfx && (
                <span className="bg-emerald-600/90 backdrop-blur-xl border border-white/10 px-4 py-2 rounded-full text-[10px] font-black text-white uppercase tracking-widest w-fit animate-pulse flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-white rounded-full"></span>
                  Audio Sync Enabled
                </span>
              )}
              {statusMsg && (
                <span className="bg-indigo-600/90 backdrop-blur-xl border border-white/10 px-4 py-2 rounded-full text-[10px] font-black text-white uppercase tracking-widest w-fit animate-pulse">
                  {statusMsg}
                </span>
              )}
            </div>
          </div>

          {/* Grading & Post-FX */}
          <div className="glass rounded-[2rem] p-8 border border-slate-800 space-y-8">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <span className="w-2 h-2 bg-indigo-500 rounded-full"></span>
                Grading & Post-FX
              </h3>
              <div className="flex items-center gap-4">
                 <button onClick={() => setFx(INITIAL_FX)} className="text-[9px] font-bold text-slate-600 hover:text-rose-400 uppercase tracking-widest">Reset</button>
                 <button 
                  onClick={handleReprocess}
                  disabled={isReprocessDisabled}
                  className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-black uppercase tracking-widest text-[9px] transition-all disabled:opacity-20 flex items-center gap-2"
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>
                  Neural Rerender
                </button>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-x-12 gap-y-6">
                <div className="space-y-4">
                  <div className="space-y-3">
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest flex justify-between">Exposure <span>{fx.brightness}%</span></label>
                    <input type="range" min="0" max="200" value={fx.brightness} onChange={(e) => updateFx('brightness', parseInt(e.target.value))} className="w-full accent-indigo-500 bg-slate-800 rounded-lg h-1" />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest flex justify-between">Contrast <span>{fx.contrast}%</span></label>
                    <input type="range" min="0" max="200" value={fx.contrast} onChange={(e) => updateFx('contrast', parseInt(e.target.value))} className="w-full accent-indigo-500 bg-slate-800 rounded-lg h-1" />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest flex justify-between">Saturation <span>{fx.saturate}%</span></label>
                    <input type="range" min="0" max="200" value={fx.saturate} onChange={(e) => updateFx('saturate', parseInt(e.target.value))} className="w-full accent-indigo-500 bg-slate-800 rounded-lg h-1" />
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-3">
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest flex justify-between">Vignette <span>{fx.vignette}%</span></label>
                    <input type="range" min="0" max="100" value={fx.vignette} onChange={(e) => updateFx('vignette', parseInt(e.target.value))} className="w-full accent-indigo-500 bg-slate-800 rounded-lg h-1" />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest flex justify-between">Motion Blur <span>{fx.blur}px</span></label>
                    <input type="range" min="0" max="10" step="0.5" value={fx.blur} onChange={(e) => updateFx('blur', parseFloat(e.target.value))} className="w-full accent-indigo-500 bg-slate-800 rounded-lg h-1" />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest flex justify-between">Hue Shift <span>{fx.hueRotate}°</span></label>
                    <input type="range" min="0" max="360" value={fx.hueRotate} onChange={(e) => updateFx('hueRotate', parseInt(e.target.value))} className="w-full accent-indigo-500 bg-slate-800 rounded-lg h-1" />
                  </div>
                </div>
            </div>
          </div>

          {/* History Selection */}
          <div className="space-y-6">
            <div className="flex items-center justify-between px-2">
              <h3 className="text-[11px] font-black text-slate-500 uppercase tracking-widest">Select Asset to Process</h3>
              <div className="h-px flex-1 bg-slate-800 mx-6"></div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {history.map((vid, idx) => (
                <button 
                  key={idx}
                  onClick={() => setSelectedVideo(vid)}
                  className={`relative aspect-video rounded-3xl overflow-hidden border-2 transition-all group ${selectedVideo?.url === vid.url ? 'border-indigo-500 scale-105 ring-4 ring-indigo-500/10' : 'border-slate-800 hover:border-slate-600'}`}
                >
                  <video src={vid.url} className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all pointer-events-none" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 to-transparent flex items-end p-4">
                    <p className="text-[8px] font-black text-white uppercase truncate tracking-widest leading-none">{vid.prompt}</p>
                  </div>
                </button>
              ))}
              {history.length === 0 && (
                <div className="col-span-full py-12 flex flex-col items-center justify-center glass rounded-[2.5rem] border-2 border-dashed border-slate-800 opacity-40">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em]">Empty Studio</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoStudio;
