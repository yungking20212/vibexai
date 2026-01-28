
export interface MemeTemplate {
  id: string;
  name: string;
  url: string;
}

export interface MemeState {
  image: string | null;
  topText: string;
  bottomText: string;
  fontSize: number;
  textColor: string;
  fontFamily: string;
  strokeWidth: number;
  strokeColor: string;
  shadowColor: string;
  shadowOffset: number;
  animationType: 'none' | 'fade' | 'slide' | 'zoom' | 'typewriter';
  animationDuration: number;
}

export enum AIStatus {
  IDLE = 'IDLE',
  LOADING_CAPTIONS = 'LOADING_CAPTIONS',
  ANALYZING = 'ANALYZING',
  EDITING = 'EDITING',
  GENERATING_VIDEO = 'GENERATING_VIDEO',
  ERROR = 'ERROR'
}

export interface VideoResult {
  url: string;
  prompt: string;
  stabilized?: boolean;
  videoRef?: any; // Stores the raw API video object for reference in re-renders
  audioUrl?: string; // Persistent audio layer
}

export interface PostFX {
  brightness: number;
  contrast: number;
  saturate: number;
  blur: number;
  sepia: number;
  vignette: number;
  hueRotate: number;
}

export type AppTab = 'editor' | 'video' | 'history';
