
import React from 'react';
import { MemeState } from '../types';

interface MemeCanvasProps {
  state: MemeState;
  onUpdate: (updates: Partial<MemeState>) => void;
}

const MemeCanvas: React.FC<MemeCanvasProps> = ({ state, onUpdate }) => {
  if (!state.image) {
    return (
      <div className="w-full aspect-[16/9] glass rounded-[2.5rem] flex flex-col items-center justify-center border-2 border-dashed border-slate-800 group hover:border-indigo-500/50 transition-all cursor-pointer">
        <div className="w-20 h-20 bg-slate-900 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
          <svg className="w-10 h-10 text-slate-600 group-hover:text-indigo-400 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
        <p className="text-slate-400 font-extrabold uppercase tracking-[0.2em] text-xs">Initialize Visual Asset</p>
      </div>
    );
  }

  const textStyle: React.CSSProperties = {
    color: state.textColor,
    fontSize: `${state.fontSize}px`,
    WebkitTextStroke: `${state.strokeWidth}px ${state.strokeColor}`,
    textShadow: state.shadowOffset > 0 ? `${state.shadowOffset}px ${state.shadowOffset}px 0px ${state.shadowColor}` : 'none',
    lineHeight: '1.1',
    fontWeight: '800',
    animationDuration: `${state.animationDuration}s`,
  };

  const getAnimationClass = () => {
    switch (state.animationType) {
      case 'fade': return 'anim-fade';
      case 'slide': return 'anim-slide';
      case 'zoom': return 'anim-zoom';
      case 'typewriter': return 'anim-typewriter';
      default: return '';
    }
  };

  // Using a combined key to reset the CSS animation when properties change
  const animKey = `${state.animationType}-${state.topText}-${state.bottomText}-${state.animationDuration}`;

  return (
    <div className="relative w-full overflow-hidden rounded-[2.5rem] shadow-[0_0_80px_rgba(99,102,241,0.15)] bg-slate-950 flex items-center justify-center border-8 border-slate-900 aspect-auto min-h-[400px]">
      {/* Decorative Corner accents */}
      <div className="absolute top-8 left-8 w-8 h-8 border-t-2 border-l-2 border-indigo-500 rounded-tl-xl opacity-40"></div>
      <div className="absolute top-8 right-8 w-8 h-8 border-t-2 border-r-2 border-indigo-500 rounded-tr-xl opacity-40"></div>
      <div className="absolute bottom-8 left-8 w-8 h-8 border-b-2 border-l-2 border-indigo-500 rounded-bl-xl opacity-40"></div>
      <div className="absolute bottom-8 right-8 w-8 h-8 border-b-2 border-r-2 border-indigo-500 rounded-br-xl opacity-40"></div>

      <img 
        src={state.image} 
        alt="Visual Data" 
        className="max-w-full h-auto object-contain select-none"
      />
      
      {/* Top Text Layer */}
      <div 
        key={`top-${animKey}`}
        className={`absolute top-10 left-0 right-0 px-8 text-center select-none meme-font pointer-events-none drop-shadow-2xl ${getAnimationClass()}`}
        style={textStyle}
      >
        {state.topText}
      </div>

      {/* Bottom Text Layer */}
      <div 
        key={`bottom-${animKey}`}
        className={`absolute bottom-10 left-0 right-0 px-8 text-center select-none meme-font pointer-events-none drop-shadow-2xl ${getAnimationClass()}`}
        style={textStyle}
      >
        {state.bottomText}
      </div>

      {/* Aesthetic Engine Label */}
      <div className="absolute bottom-6 right-8 bg-black/40 backdrop-blur-xl border border-white/10 px-3 py-1 rounded-lg text-[9px] font-black text-slate-400 uppercase tracking-widest pointer-events-none">
        Vibex Studio v1.2 // Live Preview
      </div>
    </div>
  );
};

export default MemeCanvas;
