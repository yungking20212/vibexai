
import React, { useState, useCallback } from 'react';
import { MemeState, VideoResult, AppTab } from './types';
import MemeCanvas from './components/MemeCanvas';
import TemplateGallery from './components/TemplateGallery';
import AIControls from './components/AIControls';
import VideoStudio from './components/VideoStudio';

const INITIAL_STATE: MemeState = {
  image: null,
  topText: 'TOP TEXT',
  bottomText: 'BOTTOM TEXT',
  fontSize: 48,
  textColor: '#FFFFFF',
  fontFamily: 'Oswald',
  strokeWidth: 3,
  strokeColor: '#000000',
  shadowColor: '#000000',
  shadowOffset: 3,
  animationType: 'none',
  animationDuration: 0.8,
};

const App: React.FC = () => {
  const [memeState, setMemeState] = useState<MemeState>(INITIAL_STATE);
  const [isLoadingTemplate, setIsLoadingTemplate] = useState(false);
  const [videos, setVideos] = useState<VideoResult[]>([]);
  const [activeTab, setActiveTab] = useState<AppTab>('editor');

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (readerEvent) => {
        setMemeState(prev => ({ 
          ...prev, 
          image: readerEvent.target?.result as string 
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleTemplateSelect = async (url: string) => {
    setIsLoadingTemplate(true);
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const reader = new FileReader();
      reader.onloadend = () => {
        setMemeState(prev => ({ ...prev, image: reader.result as string }));
        setIsLoadingTemplate(false);
      };
      reader.readAsDataURL(blob);
    } catch (error) {
      console.error("Error loading template image:", error);
      setIsLoadingTemplate(false);
      alert("Failed to load template.");
    }
  };

  const updateField = (field: keyof MemeState, value: any) => {
    setMemeState(prev => ({ ...prev, [field]: value }));
  };

  const handleVideoGenerated = (url: string, stabilized: boolean, videoRef?: any) => {
    setVideos(prev => [{ url, prompt: 'Generated Asset', stabilized, videoRef }, ...prev]);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-transparent text-slate-200">
      {/* Studio Navigation (Left) */}
      <aside className="w-20 hidden md:flex flex-col items-center py-8 glass border-r border-slate-800 space-y-10 z-50">
        <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white font-black text-2xl shadow-indigo-500/20 shadow-xl select-none">V</div>
        <div className="flex-1 flex flex-col gap-6">
          <button 
            onClick={() => setActiveTab('editor')}
            className={`p-3 rounded-xl transition-all border ${activeTab === 'editor' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30 shadow-lg shadow-indigo-500/5' : 'text-slate-500 hover:text-white border-transparent'}`}
            title="Image Editor"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
          </button>
          <button 
            onClick={() => setActiveTab('video')}
            className={`p-3 rounded-xl transition-all border ${activeTab === 'video' ? 'bg-orange-500/10 text-orange-400 border-orange-500/30 shadow-lg shadow-orange-500/5' : 'text-slate-500 hover:text-white border-transparent'}`}
            title="Video Studio"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
          </button>
          <button 
            onClick={() => setActiveTab('history')}
            className={`p-3 rounded-xl transition-all border ${activeTab === 'history' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 shadow-lg shadow-emerald-500/5' : 'text-slate-500 hover:text-white border-transparent'}`}
            title="Asset Library"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
          </button>
        </div>
        <button className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 overflow-hidden ring-2 ring-transparent hover:ring-indigo-500/30 transition-all">
          <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=vibex" alt="User" />
        </button>
      </aside>

      {/* Main Viewport */}
      <main className="flex-1 flex flex-col h-full bg-slate-950/50">
        <header className="h-16 flex items-center justify-between px-8 border-b border-slate-800 glass shrink-0 z-40">
          <div className="flex items-center gap-4">
            <h1 className="text-xs font-black uppercase tracking-[0.3em] text-slate-500">Workspace / {activeTab}</h1>
            <span className="w-1.5 h-1.5 bg-slate-700 rounded-full"></span>
            <input 
              type="text" 
              defaultValue="Master Project Alpha" 
              className="bg-transparent border-none text-slate-100 font-black focus:ring-0 w-64 text-sm tracking-widest uppercase"
            />
          </div>
          <div className="flex items-center gap-4">
             <div className="hidden sm:flex items-center gap-2 bg-slate-900/50 px-3 py-1.5 rounded-full border border-slate-800">
                <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Gemini 3 Pro Online</span>
             </div>
             <button className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-[10px] font-black uppercase tracking-widest text-white transition-all shadow-xl shadow-indigo-500/10 active:scale-95">
               Deploy Asset
             </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {activeTab === 'editor' && (
            <div className="flex flex-col lg:flex-row h-full animate-in fade-in slide-in-from-left-4 duration-500">
              <div className="flex-1 p-12 flex flex-col items-center">
                 <div className="w-full max-w-4xl space-y-12">
                   <MemeCanvas state={memeState} onUpdate={(updates) => setMemeState(prev => ({ ...prev, ...updates }))} />
                   {!memeState.image && !isLoadingTemplate && <TemplateGallery onSelect={handleTemplateSelect} />}
                 </div>
              </div>
              <aside className="w-full lg:w-[420px] glass border-l border-slate-800 shrink-0 p-8 space-y-10 overflow-y-auto">
                 <div className="flex items-center gap-2">
                    <span className="w-2 h-6 bg-indigo-500 rounded-full"></span>
                    <h2 className="text-xl font-bold text-white tracking-tight">Image Synthesis</h2>
                 </div>
                 <div className="space-y-8">
                    <div className="space-y-3">
                      <label className="text-[11px] font-black text-slate-500 uppercase tracking-widest px-1">Asset Source</label>
                      <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" id="file-upload" />
                      <label htmlFor="file-upload" className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-slate-800 hover:border-indigo-500/30 rounded-[2rem] cursor-pointer bg-slate-900/30 group">
                        <svg className="w-8 h-8 text-slate-600 group-hover:text-indigo-400 mb-2 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest group-hover:text-slate-300">Synchronize Media</span>
                      </label>
                    </div>
                    <div className="space-y-6">
                      <div className="space-y-3">
                        <label className="text-[11px] font-black text-slate-500 uppercase tracking-widest px-1">Headline Content</label>
                        <textarea value={memeState.topText} onChange={(e) => updateField('topText', e.target.value)} className="w-full glass-input rounded-2xl px-5 py-4 text-slate-100 font-bold text-lg outline-none resize-none h-24" />
                      </div>
                      <div className="space-y-3">
                        <label className="text-[11px] font-black text-slate-500 uppercase tracking-widest px-1">Sub-Headline</label>
                        <textarea value={memeState.bottomText} onChange={(e) => updateField('bottomText', e.target.value)} className="w-full glass-input rounded-2xl px-5 py-4 text-slate-100 font-bold text-lg outline-none resize-none h-24" />
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest px-1">Visual Properties</h3>
                        <button 
                          onClick={() => setMemeState(INITIAL_STATE)}
                          className="text-[10px] font-bold text-slate-600 hover:text-rose-400 uppercase"
                        >Reset Styling</button>
                      </div>

                      <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Text Scale</label>
                            <input type="range" min="20" max="150" value={memeState.fontSize} onChange={(e) => updateField('fontSize', parseInt(e.target.value))} className="w-full accent-indigo-500 bg-slate-800 rounded-lg h-1" />
                          </div>
                          <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Core Color</label>
                            <input type="color" value={memeState.textColor} onChange={(e) => updateField('textColor', e.target.value)} className="w-full h-10 rounded-xl cursor-pointer bg-transparent" />
                          </div>
                        </div>
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Stroke Weight</label>
                            <input type="range" min="0" max="10" step="0.5" value={memeState.strokeWidth} onChange={(e) => updateField('strokeWidth', parseFloat(e.target.value))} className="w-full accent-indigo-500 bg-slate-800 rounded-lg h-1" />
                          </div>
                          <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Shadow Depth</label>
                            <input type="range" min="0" max="10" value={memeState.shadowOffset} onChange={(e) => updateField('shadowOffset', parseInt(e.target.value))} className="w-full accent-indigo-500 bg-slate-800 rounded-lg h-1" />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-4 pt-4 border-t border-slate-800">
                        <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Motion Graphics</h3>
                        <div className="grid grid-cols-2 gap-6">
                          <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Sequence</label>
                            <select 
                              value={memeState.animationType}
                              onChange={(e) => updateField('animationType', e.target.value)}
                              className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-[10px] font-bold text-slate-300 outline-none appearance-none"
                            >
                              <option value="none">Static</option>
                              <option value="fade">Fade In</option>
                              <option value="slide">Slide Up</option>
                              <option value="zoom">Zoom In</option>
                              <option value="typewriter">Typewriter</option>
                            </select>
                          </div>
                          <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Duration (s)</label>
                            <input 
                              type="range" min="0.1" max="3" step="0.1"
                              value={memeState.animationDuration}
                              onChange={(e) => updateField('animationDuration', parseFloat(e.target.value))}
                              className="w-full accent-indigo-500 bg-slate-800 rounded-lg h-1"
                            />
                            <div className="text-[9px] text-right text-slate-600 font-mono">{memeState.animationDuration}s</div>
                          </div>
                        </div>
                      </div>
                    </div>
                 </div>
                 <AIControls 
                    image={memeState.image} 
                    onApplyCaption={(top, bottom) => setMemeState(prev => ({ ...prev, topText: top, bottomText: bottom }))}
                    onApplyImage={(img) => setMemeState(prev => ({ ...prev, image: img }))}
                    onVideoGenerated={handleVideoGenerated}
                 />
              </aside>
            </div>
          )}

          {activeTab === 'video' && (
            <div className="p-12 animate-in fade-in slide-in-from-right-4 duration-500">
               <VideoStudio 
                initialImage={memeState.image} 
                history={videos} 
                onVideoGenerated={handleVideoGenerated} 
               />
            </div>
          )}

          {activeTab === 'history' && (
            <div className="p-12 space-y-12 animate-in fade-in zoom-in-95 duration-500">
               <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-black text-white uppercase tracking-tighter">Asset Library</h2>
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">{videos.length} Generated Clips</p>
               </div>
               <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                  {videos.map((vid, idx) => (
                    <div key={idx} className="glass rounded-[2rem] overflow-hidden p-3 border border-slate-800 hover:border-indigo-500/30 transition-all group">
                       <div className="aspect-video bg-black rounded-2xl overflow-hidden mb-4 relative">
                          <video src={vid.url} className="w-full h-full object-cover" controls />
                          <div className="absolute top-2 left-2 bg-indigo-600 text-[8px] font-black px-2 py-1 rounded text-white uppercase">VEO 3.1</div>
                       </div>
                       <p className="text-[10px] font-black text-slate-200 uppercase tracking-widest px-2 mb-1 truncate">{vid.prompt}</p>
                       <p className="text-[9px] font-bold text-slate-500 uppercase px-2 mb-4">Stable: {vid.stabilized ? 'YES' : 'NO'}</p>
                       <button className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-[9px] font-black text-slate-300 uppercase tracking-[0.2em] rounded-xl transition-colors">Download RAW</button>
                    </div>
                  ))}
                  {videos.length === 0 && (
                    <div className="col-span-full py-24 text-center glass rounded-[3rem] border-2 border-dashed border-slate-800">
                       <p className="text-slate-600 font-black uppercase tracking-[0.5em]">No Assets Found</p>
                    </div>
                  )}
               </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default App;
