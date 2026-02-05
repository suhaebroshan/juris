export enum Sender {
  User = 'user',
  Bot = 'juris'
}

export enum LegalMode {
  General = 'General Counsel',
  Drafting = 'Drafting Assistant',
  Argument = 'Mock Argument',
  Bench = 'Bench Simulation',
  Verifier = 'Citation Verifier',
  Translation = 'Legal Translation',
  Research = 'Case Research'
}

export interface UserProfile {
  id: string;
  username: string;
  name: string;
  barNumber: string; 
}

export interface Message {
  id: string;
  text: string;
  sender: Sender;
  timestamp: Date;
  isStreaming?: boolean;
  citations?: string[];
  files?: FilePreview[]; 
}

export interface FilePreview {
  name: string;
  type: string;
  data: string; // Base64
}

export interface ChatSession {
  id: string;
  title: string;
  mode: LegalMode; 
  messages: Message[];
  updatedAt: Date;
  isPinned: boolean;
  isVoiceActive?: boolean; 
}