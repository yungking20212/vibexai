
import React from 'react';
import { MemeTemplate } from '../types';

const TEMPLATES: MemeTemplate[] = [
  { id: '1', name: 'Boyfriend', url: 'https://picsum.photos/id/1011/600/400' },
  { id: '2', name: 'Buttons', url: 'https://picsum.photos/id/1012/600/400' },
  { id: '3', name: 'Bling', url: 'https://picsum.photos/id/1015/600/400' },
  { id: '4', name: 'Cat Woman', url: 'https://picsum.photos/id/1025/600/400' },
  { id: '5', name: 'Hero Slap', url: 'https://picsum.photos/id/1035/600/400' },
  { id: '6', name: 'Opinion', url: 'https://picsum.photos/id/1045/600/400' },
];

interface TemplateGalleryProps {
  onSelect: (url: string) => void;
}

const TemplateGallery: React.FC<TemplateGalleryProps> = ({ onSelect }) => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between px-2">
        <h3 className="text-xs font-black uppercase tracking-[0.3em] text-slate-500">Global Templates Library</h3>
        <span className="h-px flex-1 bg-slate-800 mx-6"></span>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
        {TEMPLATES.map((tpl) => (
          <button
            key={tpl.id}
            onClick={() => onSelect(tpl.url)}
            className="group relative overflow-hidden rounded-3xl bg-slate-900 border border-slate-800 hover:border-indigo-500/50 transition-all duration-300 shadow-xl hover:shadow-indigo-500/10 active:scale-95"
          >
            <img 
              src={tpl.url} 
              alt={tpl.name} 
              className="w-full aspect-video object-cover group-hover:scale-110 group-hover:rotate-2 transition-transform duration-500 grayscale group-hover:grayscale-0"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
              <span className="text-[10px] text-white font-black uppercase tracking-widest">{tpl.name}</span>
            </div>
            <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-all translate-x-4 group-hover:translate-x-0">
               <div className="bg-indigo-600 text-white p-2 rounded-xl shadow-xl">
                 <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 4v16m8-8H4" /></svg>
               </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export default TemplateGallery;
