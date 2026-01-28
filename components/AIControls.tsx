
import React, { useState } from 'react';
import { GeminiService } from '../services/geminiService';
import { AIStatus } from '../types';

interface AIControlsProps {
  image: string | null;
  onApplyCaption: (top: string, bottom: string) => void;
  onApplyImage: (newImage: string) => void;
  onVideoGenerated: (url: string, stabilized: boolean) => void;
}

const AIControls: React.FC<AIControlsProps> = ({ image, onApplyCaption, onApplyImage, onVideoGenerated }) => {
  const [status, setStatus] = useState<AIStatus>(AIStatus.IDLE);
  const [captions, setCaptions] = useState<string[]>([]);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [videoPrompt, setVideoPrompt] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleError = async (error: any) => {
    console.error("[VIBEX AI ERROR]", error);
    const errorStr = JSON.stringify(error).toLowerCase() + (error.message || "").toLowerCase();
    
    if (errorStr.includes("429") || errorStr.includes("quota") || errorStr.includes("resource_exhausted")) {
      setErrorMsg("API Quota Reached. We've attempted retries, but the server is currently at capacity for this key. Please try again in 1-2 minutes.");
    } else if (errorStr.includes("requested entity was not found")) {
      setErrorMsg("API Key configuration error. Please re-select your key.");
      if (window.aistudio) await window.aistudio.openSelectKey();
    } else {
      setErrorMsg("Neural link interrupted. Please check your connection or try a simpler prompt.");
    }
    
    setStatus(AIStatus.ERROR);
    // Persist error slightly longer if it's a quota issue
    const timeout = errorStr.includes("quota") ? 8000 : 5000;
    setTimeout(() => {
      setErrorMsg(null);
      setStatus(AIStatus.IDLE);
    }, timeout);
  };

  const handleMagicCaption = async () => {
    if (!image) return;
    setStatus(AIStatus.LOADING_CAPTIONS);
    try {
      const suggestions = await GeminiService.generateCaptions(image);
      setCaptions(suggestions);
      setStatus(AIStatus.IDLE);
    } catch (error) {
      handleError(error);
    }
  };

  const handleAnalyze = async () => {
    if (!image) return;
    if (window.aistudio && !(await window.aistudio.hasSelectedApiKey())) {
       await window.aistudio.openSelectKey();
    }
    setStatus(AIStatus.ANALYZING);
    try {
      const result = await GeminiService.analyzeImage(image);
      setAnalysis(result);
      setStatus(AIStatus.IDLE);
    } catch (error) {
      handleError(error);
    }
  };

  const handleVideoGen = async () => {
    if (!videoPrompt) return;
    if (window.aistudio && !(await window.aistudio.hasSelectedApiKey())) {
      await window.aistudio.openSelectKey();
    }
    setStatus(AIStatus.GENERATING_VIDEO);
    try {
      const result = await GeminiService.generateVideo(videoPrompt, image || undefined, (msg) => setStatusMsg(msg));
      onVideoGenerated(result.url, result.stabilized);
      setVideoPrompt("");
      setStatus(AIStatus.IDLE);
      setStatusMsg("");
    } catch (error: any) {
      handleError(error);
      setStatusMsg("");
    }
  };

  const splitCaption = (caption: string) => {
    const words = caption.split(' ');
    const mid = Math.ceil(words.length / 2);
    const top = words.slice(0, mid).join(' ');
    const bottom = words.slice(mid).join(' ');
    onApplyCaption(top, bottom);
  };

  return (
    <div className="space-y-10 pt-4">
      {/* Dynamic Error/Notification Overlay */}
      {errorMsg && (
        <div className="fixed bottom-10 right-10 left-10 md:left-auto md:w-96 bg-rose-600 text-white px-8 py-6 rounded-3xl shadow-[0_20px_50px_rgba(225,29,72,0.3)] animate-in slide-in-from-bottom-10 duration-500 z-[100] border border-rose-400/30">
          <div className="flex items-start gap-4">
            <div className="p-2 bg-white/20 rounded-full shrink-0">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </div>
            <div>
              <p className="font-black uppercase tracking-widest text-[10px] mb-1 opacity-80">System Alert</p>
              <p className="font-bold text-sm leading-relaxed">{errorMsg}</p>
            </div>
          </div>
        </div>
      )}

      {/* Magic Caption Section */}
      <div className="space-y-4">
        <button
          onClick={handleMagicCaption}
          disabled={!image || status !== AIStatus.IDLE}
          className={`group w-full relative flex items-center justify-center gap-3 py-5 px-6 rounded-2xl font-black text-sm uppercase tracking-widest transition-all overflow-hidden
            ${!image ? 'bg-slate-900 text-slate-600 cursor-not-allowed opacity-50' : 'bg-white text-black hover:scale-[1.02] active:scale-95 shadow-[0_0_30px_rgba(255,255,255,0.1)] hover:shadow-white/20'}`}
        >
          {status === AIStatus.LOADING_CAPTIONS && (
            <div className="absolute inset-0 bg-indigo-600/20 flex items-center justify-center">
               <div className="w-full h-1 bg-indigo-500 absolute bottom-0 animate-pulse"></div>
               <div className="flex gap-1">
                 <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce"></div>
                 <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                 <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.4s]"></div>
               </div>
            </div>
          )}
          <span className="relative z-10 flex items-center gap-2">
            <span className="text-lg">✨</span>
            {status === AIStatus.LOADING_CAPTIONS ? 'Analyzing Context...' : 'Magic Caption'}
          </span>
        </button>

        {captions.length > 0 && (
          <div className="grid gap-2 animate-in fade-in slide-in-from-top-2 duration-300">
            {captions.map((cap, idx) => (
              <button
                key={idx}
                onClick={() => splitCaption(cap)}
                className="text-left p-4 text-xs bg-slate-900 hover:bg-indigo-500/10 border border-slate-800 hover:border-indigo-500/50 rounded-xl transition-all font-bold text-slate-300 hover:text-indigo-400 group"
              >
                <span className="opacity-0 group-hover:opacity-100 transition-opacity mr-2">→</span>
                "{cap}"
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="h-px bg-slate-800 w-full"></div>

      {/* Video Generation Tool */}
      <div className="space-y-4">
        <h4 className="text-[11px] font-black text-slate-500 uppercase tracking-[0.2em] flex items-center gap-3">
          <span className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-pulse"></span>
          Cinematic Engine (VEO)
        </h4>
        <div className="space-y-3">
          <textarea
            value={videoPrompt}
            onChange={(e) => setVideoPrompt(e.target.value)}
            placeholder="Describe cinematic motion... e.g. 'Glitch zoom into neon Tokyo'"
            className="w-full glass-input rounded-2xl px-4 py-4 text-xs font-bold text-slate-300 outline-none h-28 leading-relaxed focus:bg-white/5"
          />
          <button
            onClick={handleVideoGen}
            disabled={!videoPrompt || (status !== AIStatus.IDLE && status !== AIStatus.ERROR)}
            className="w-full py-4 bg-orange-600 hover:bg-orange-500 text-white rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-3 shadow-lg shadow-orange-950/20 active:scale-95 disabled:opacity-30"
          >
            {status === AIStatus.GENERATING_VIDEO ? (
              <div className="flex items-center gap-3">
                <div className="flex gap-1">
                  <div className="w-1.5 h-1.5 bg-white rounded-full animate-bounce"></div>
                  <div className="w-1.5 h-1.5 bg-white rounded-full animate-bounce [animation-delay:0.2s]"></div>
                  <div className="w-1.5 h-1.5 bg-white rounded-full animate-bounce [animation-delay:0.4s]"></div>
                </div>
                <span>Rendering...</span>
              </div>
            ) : (
              <>
                <span>Generate Video clip</span>
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" /></svg>
              </>
            )}
          </button>
          {statusMsg && (
            <div className="bg-orange-500/5 border border-orange-500/10 p-4 rounded-2xl">
               <div className="flex items-center gap-3">
                 <div className="w-1 h-1 bg-orange-500 rounded-full animate-ping"></div>
                 <p className="text-[9px] text-orange-400 font-black uppercase tracking-widest">{statusMsg}</p>
               </div>
            </div>
          )}
        </div>
      </div>

      <div className="h-px bg-slate-800 w-full"></div>

      {/* Logic & Meta Section */}
      <div className="grid grid-cols-1 gap-4">
        <button
          onClick={handleAnalyze}
          disabled={!image || (status !== AIStatus.IDLE && status !== AIStatus.ERROR)}
          className="flex items-center justify-between p-4 bg-slate-900 hover:bg-slate-800 rounded-2xl border border-slate-800 transition-all group"
        >
          <div className="flex items-center gap-3">
            <span className="p-2 bg-emerald-500/10 text-emerald-500 rounded-lg">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>
            </span>
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 group-hover:text-slate-200">
              {status === AIStatus.ANALYZING ? 'Scanning...' : 'Visual Insights'}
            </span>
          </div>
          <span className="text-xs text-slate-600">
             {status === AIStatus.ANALYZING ? (
               <div className="w-4 h-4 border-2 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin"></div>
             ) : 'Scan'}
          </span>
        </button>

        {analysis && (
          <div className="p-6 glass rounded-[2rem] text-[11px] text-slate-400 leading-relaxed font-medium animate-in slide-in-from-right-4 border border-emerald-500/10 shadow-inner">
            <div className="w-1 h-8 bg-emerald-500 absolute left-0 top-8 rounded-r"></div>
            {analysis}
          </div>
        )}
      </div>
    </div>
  );
};

export default AIControls;
