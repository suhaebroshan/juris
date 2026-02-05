import React, { useState, useRef, useEffect, useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import { streamLegalResponse } from './services/geminiService';
import { connectLiveSession, disconnectLiveSession } from './services/liveService';
import { 
    saveUserSessions, 
    getUserSessions, 
    loginUser, 
    registerUser, 
    getCurrentUser, 
    saveCurrentUserSession, 
    logoutUser 
} from './services/storageService';
import { Message, Sender, LegalMode, FilePreview, ChatSession, UserProfile } from './types';
import LoadingDots from './components/LoadingDots';
import { MODE_DESCRIPTIONS, MODE_WELCOME_MESSAGES, MODE_SYSTEM_INSTRUCTIONS } from './constants';

// --- Icons ---
const SendIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
    <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
  </svg>
);
const PaperClipIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M18.375 12.739l-7.693 7.693a4.5 4.5 0 01-6.364-6.364l10.94-10.94A3 3 0 1119.5 7.372L8.552 18.32m.009-.01l-.01.01m5.699-9.941l-7.81 7.81a1.5 1.5 0 002.112 2.13" />
  </svg>
);
const ScaleIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.2} stroke="currentColor" className={className || "w-6 h-6"}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v17.25m0 0c-1.472 0-2.882.265-4.185.75M12 20.25c1.472 0 2.882.265 4.185.75M18.75 4.97A48.416 48.416 0 0012 4.5c-2.291 0-4.545.16-6.75.47m13.5 0c1.01.143 2.01.317 3 .52m-3-.52l2.62 10.726c.122.499-.106 1.028-.589 1.202a5.988 5.988 0 01-2.031.352 5.988 5.988 0 01-2.031-.352c-.483-.174-.711-.703-.59-1.202L18.75 4.971zm-16.5.52c.99-.203 1.99-.377 3-.52m0 0l2.62 10.726c.122.499-.106 1.028-.589 1.202a5.989 5.989 0 01-2.031.352 5.989 5.989 0 01-2.031-.352c-.483-.174-.711-.703-.59-1.202L5.25 4.971z" />
  </svg>
);
const MenuIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-7 h-7">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 9h16.5m-16.5 6.75h16.5" />
  </svg>
);
const PlusIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
  </svg>
);
const TrashIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
    </svg>
);
const PinIcon = ({ filled }: { filled: boolean }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill={filled ? "currentColor" : "none"} viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3.5 h-3.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z" />
    </svg>
);
const EditIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3.5 h-3.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" />
    </svg>
);
const CollapseIcon = ({ collapsed }: { collapsed: boolean }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={`w-5 h-5 transition-transform ${collapsed ? 'rotate-180' : ''}`}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
    </svg>
);
const MicIcon = ({ active }: { active: boolean }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill={active ? "currentColor" : "none"} viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
    </svg>
);
const StopIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24" className="w-8 h-8">
        <rect x="6" y="6" width="12" height="12" rx="2" />
    </svg>
);
const CheckIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4 text-green-500">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
);
const CloseIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4 text-red-500">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
);
const XIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

// --- Auth Portal ---
const AuthPortal: React.FC<{ onAuthSuccess: (user: UserProfile) => void }> = ({ onAuthSuccess }) => {
    const [isLogin, setIsLogin] = useState(true);
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [name, setName] = useState("");
    const [barId, setBarId] = useState("");
    const [error, setError] = useState("");

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        
        try {
            let user: UserProfile;
            if (isLogin) {
                user = loginUser(username, password);
            } else {
                if (!name || !username || !password) throw new Error("Please fill all required fields.");
                user = registerUser(username, password, name, barId);
            }
            saveCurrentUserSession(user);
            onAuthSuccess(user);
        } catch (err: any) {
            setError(err.message || "Authentication failed.");
        }
    };

    return (
        <div className="fixed inset-0 z-50 bg-[#050505] flex flex-col items-center justify-center p-4">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-juris-gold/10 via-black to-black opacity-80"></div>
            <div className="relative z-10 w-full max-w-md bg-[#0A0A0A] border border-white/10 p-8 rounded-2xl shadow-2xl">
                 <div className="flex justify-center mb-6">
                    <ScaleIcon className="w-16 h-16 text-juris-gold" />
                 </div>
                 <h1 className="text-2xl font-serif text-center text-white mb-2">JURIS INTELLIGENCE</h1>
                 <p className="text-center text-gray-500 text-sm mb-6 font-mono">AUTHORIZED PERSONNEL ONLY</p>
                 
                 {error && <div className="bg-red-900/20 text-red-400 text-xs p-3 rounded mb-4 text-center border border-red-900/50">{error}</div>}

                 <form onSubmit={handleSubmit} className="space-y-4">
                     {!isLogin && (
                        <>
                            <div>
                                <label className="block text-[10px] font-bold text-juris-gold uppercase tracking-widest mb-1">Full Name</label>
                                <input type="text" value={name} onChange={e => setName(e.target.value)} className="w-full bg-black/50 border border-white/10 text-white p-3 rounded-lg focus:border-juris-gold focus:outline-none transition-colors text-sm" placeholder="e.g. Adv. R. K. Sharma" />
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold text-juris-gold uppercase tracking-widest mb-1">Bar ID (Optional)</label>
                                <input type="text" value={barId} onChange={e => setBarId(e.target.value)} className="w-full bg-black/50 border border-white/10 text-white p-3 rounded-lg focus:border-juris-gold focus:outline-none transition-colors text-sm" placeholder="e.g. D/1234/2024" />
                            </div>
                        </>
                     )}
                     <div>
                         <label className="block text-[10px] font-bold text-juris-gold uppercase tracking-widest mb-1">Username</label>
                         <input type="text" value={username} onChange={e => setUsername(e.target.value)} className="w-full bg-black/50 border border-white/10 text-white p-3 rounded-lg focus:border-juris-gold focus:outline-none transition-colors text-sm" required />
                     </div>
                     <div>
                         <label className="block text-[10px] font-bold text-juris-gold uppercase tracking-widest mb-1">Password</label>
                         <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="w-full bg-black/50 border border-white/10 text-white p-3 rounded-lg focus:border-juris-gold focus:outline-none transition-colors text-sm" required />
                     </div>

                     <button type="submit" className="w-full bg-juris-gold text-black font-bold py-3 rounded-lg hover:bg-white transition-colors shadow-[0_0_15px_rgba(197,160,89,0.4)] mt-4">
                         {isLogin ? "ACCESS TERMINAL" : "REGISTER CREDENTIALS"}
                     </button>
                 </form>

                 <div className="mt-6 text-center">
                     <button onClick={() => { setIsLogin(!isLogin); setError(""); }} className="text-xs text-gray-500 hover:text-juris-gold underline">
                         {isLogin ? "New Counsel? Register Here" : "Existing User? Login Here"}
                     </button>
                 </div>
            </div>
        </div>
    );
};

// --- Cinematic Boot ---
const CinematicBoot: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        const interval = setInterval(() => {
            setProgress(prev => {
                if (prev >= 100) {
                    clearInterval(interval);
                    setTimeout(onComplete, 800);
                    return 100;
                }
                return Math.min(prev + (Math.floor(Math.random() * 5) + 1), 100);
            });
        }, 50);
        return () => clearInterval(interval);
    }, [onComplete]);

    return (
        <div className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-juris-gold/10 via-black to-black opacity-60"></div>
            <div className="relative z-10 flex flex-col items-center">
                <div className="relative w-32 h-32 mb-10">
                    <div className="absolute inset-0 rounded-full border border-juris-gold/20 animate-[spin_4s_linear_infinite]"></div>
                    <div className="absolute inset-2 rounded-full border-t border-juris-gold/60 animate-[spin_2s_linear_infinite_reverse]"></div>
                    <div className="absolute inset-0 flex items-center justify-center">
                        <ScaleIcon className="w-12 h-12 text-juris-gold drop-shadow-[0_0_15px_rgba(197,160,89,0.5)]" />
                    </div>
                </div>
                <h1 className="text-4xl font-serif font-bold tracking-[0.3em] text-transparent bg-clip-text bg-gradient-to-r from-white via-juris-gold to-white animate-shimmer mb-4">JURIS</h1>
                <div className="w-64 h-0.5 bg-gray-900 rounded-full overflow-hidden relative">
                    <div className="absolute top-0 left-0 h-full bg-juris-gold shadow-[0_0_10px_#C5A059] transition-all duration-100 ease-out" style={{ width: `${progress}%` }} />
                </div>
                <div className="mt-4 font-mono text-[10px] text-juris-gold/70 tracking-widest uppercase">
                    {progress < 30 ? "Initializing Neural Core..." : progress < 60 ? "Loading Indian Penal Code Modules..." : progress < 90 ? "Establishing Secure Connection..." : "Access Granted"}
                </div>
            </div>
        </div>
    );
};

// --- Helper for Initial Message ---
const createInitialMessage = (mode: LegalMode): Message => ({
    id: Date.now().toString(),
    text: MODE_WELCOME_MESSAGES[mode],
    sender: Sender.Bot,
    timestamp: new Date()
});

const App: React.FC = () => {
  // --- Auth State ---
  const [user, setUser] = useState<UserProfile | null>(null);
  
  // --- App State ---
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [attachedFiles, setAttachedFiles] = useState<FilePreview[]>([]);
  
  // --- UI State ---
  const [showSidebar, setShowSidebar] = useState(false); 
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false); 
  const [showModeMenu, setShowModeMenu] = useState(false);
  const [showBoot, setShowBoot] = useState(true);
  
  // --- Edit State ---
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editMessageValue, setEditMessageValue] = useState('');
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editTitleValue, setEditTitleValue] = useState('');

  // --- Voice State ---
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState("Connecting...");
  // Track ongoing transcripts
  const [voiceTranscriptBuffer, setVoiceTranscriptBuffer] = useState<{user: string, bot: string}>({user: '', bot: ''});
  // Track IDs of messages currently being streamed via voice
  const [voiceMessageIds, setVoiceMessageIds] = useState<{user: string | null, bot: string | null}>({user: null, bot: null});

  // --- Refs ---
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const sidebarRef = useRef<HTMLDivElement>(null);

  // --- Initialization & Persistence ---
  useEffect(() => {
      // Check for cached user session on load
      const cachedUser = getCurrentUser();
      if (cachedUser) {
          setUser(cachedUser);
          const userSessions = getUserSessions(cachedUser.id);
          setSessions(userSessions);
          if (userSessions.length > 0 && !activeSessionId) {
             // Optional: restore last session
          }
      } else {
          setShowBoot(false); // If no user, show login immediately
      }
  }, []);

  // Save sessions specifically for the current user whenever they change
  useEffect(() => {
      if (user) {
          saveUserSessions(user.id, sessions);
      }
  }, [sessions, user]);

  useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
          if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
              setShowModeMenu(false);
          }
      };
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
      // Ensure there's always one chat if logged in and empty
      if (user && !showBoot && sessions.length === 0) {
          createNewChat(LegalMode.General);
      }
  }, [showBoot, sessions.length, user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [sessions, activeSessionId, isLoading, attachedFiles, voiceTranscriptBuffer]);

  // --- Computed ---
  const activeSession = useMemo(() => sessions.find(s => s.id === activeSessionId), [sessions, activeSessionId]);
  const currentMode = activeSession?.mode || LegalMode.General;
  const sortedSessions = useMemo(() => {
      return [...sessions].sort((a, b) => {
          if (a.isPinned && !b.isPinned) return -1;
          if (!a.isPinned && b.isPinned) return 1;
          return b.updatedAt.getTime() - a.updatedAt.getTime();
      });
  }, [sessions]);

  // --- Handlers ---
  const handleAuthSuccess = (loggedInUser: UserProfile) => {
      setUser(loggedInUser);
      // Load this user's sessions
      const loadedSessions = getUserSessions(loggedInUser.id);
      setSessions(loadedSessions);
      setShowBoot(true); // Trigger boot sequence
  };

  const handleLogout = () => {
      logoutUser();
      setUser(null);
      setSessions([]);
      setActiveSessionId(null);
      setShowBoot(false);
  };

  const createNewChat = (mode: LegalMode) => {
      const newSession: ChatSession = {
          id: Date.now().toString(),
          title: 'New Matter',
          mode: mode,
          messages: [createInitialMessage(mode)],
          updatedAt: new Date(),
          isPinned: false
      };
      setSessions(prev => [newSession, ...prev]);
      setActiveSessionId(newSession.id);
      if (window.innerWidth < 768) setShowSidebar(false);
  };

  const handleModeSelect = (mode: LegalMode) => {
      if (activeSession && activeSession.messages.length <= 1) {
          const updatedSession = { ...activeSession, mode: mode, messages: [createInitialMessage(mode)], updatedAt: new Date() };
          setSessions(prev => prev.map(s => s.id === activeSession.id ? updatedSession : s));
      } else {
          createNewChat(mode);
      }
      setShowModeMenu(false);
  };

  const deleteChat = (e: React.MouseEvent, id: string) => {
      e.stopPropagation();
      setSessions(prev => prev.filter(s => s.id !== id));
      if (activeSessionId === id) setActiveSessionId(null);
  };

  const togglePin = (e: React.MouseEvent, id: string) => {
      e.stopPropagation();
      setSessions(prev => prev.map(s => s.id === id ? { ...s, isPinned: !s.isPinned } : s));
  };

  const startEditingSession = (e: React.MouseEvent, session: ChatSession) => {
      e.stopPropagation();
      setEditingSessionId(session.id);
      setEditTitleValue(session.title);
  };

  const saveTitle = () => {
      if (editingSessionId) {
          setSessions(prev => prev.map(s => s.id === editingSessionId ? { ...s, title: editTitleValue } : s));
          setEditingSessionId(null);
      }
  };

  // --- Message Editing Handlers ---
  const startEditingMessage = (msg: Message) => {
      setEditingMessageId(msg.id);
      setEditMessageValue(msg.text);
  };

  const saveMessageEdit = () => {
      if (!editingMessageId || !activeSessionId) return;
      setSessions(prev => prev.map(s => {
          if (s.id !== activeSessionId) return s;
          return {
              ...s,
              messages: s.messages.map(m => m.id === editingMessageId ? { ...m, text: editMessageValue } : m)
          };
      }));
      setEditingMessageId(null);
  };

  const cancelMessageEdit = () => {
      setEditingMessageId(null);
      setEditMessageValue("");
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const filePromises = Array.from(files).map(file => {
        return new Promise<FilePreview>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve({ name: file.name, type: file.type, data: reader.result as string });
            reader.readAsDataURL(file);
        });
    });
    const newFiles = await Promise.all(filePromises);
    setAttachedFiles(prev => [...prev, ...newFiles]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeAttachment = (indexToRemove: number) => {
      setAttachedFiles(prev => prev.filter((_, index) => index !== indexToRemove));
  };

  const handleSend = async (overrideText?: string) => {
    const textToSend = overrideText || inputValue;
    if ((!textToSend.trim() && attachedFiles.length === 0) || isLoading || !activeSessionId) return;

    const currentId = activeSessionId;
    const sessionMode = activeSession?.mode || LegalMode.General;

    const isFirstUserMsg = activeSession?.messages.length === 1; 
    if (isFirstUserMsg) {
        const generatedTitle = textToSend.slice(0, 30) + (textToSend.length > 30 ? '...' : '');
        setSessions(prev => prev.map(s => s.id === currentId ? { ...s, title: generatedTitle } : s));
    }

    const userMsg: Message = {
      id: Date.now().toString(),
      text: textToSend,
      sender: Sender.User,
      timestamp: new Date(),
      files: attachedFiles.length > 0 ? attachedFiles : undefined
    };

    setSessions(prev => prev.map(s => s.id === currentId ? { ...s, messages: [...s.messages, userMsg], updatedAt: new Date() } : s));
    setInputValue('');
    setAttachedFiles([]);
    setIsLoading(true);

    const botMsgId = (Date.now() + 1).toString();
    const botMsg: Message = { id: botMsgId, text: '', sender: Sender.Bot, timestamp: new Date(), isStreaming: true };
    setSessions(prev => prev.map(s => s.id === currentId ? { ...s, messages: [...s.messages, botMsg] } : s));

    const systemInstruction = MODE_SYSTEM_INSTRUCTIONS[sessionMode];
    const promptPrefix = `[CURRENT MODE: ${sessionMode}]`;
    const fullPrompt = `${promptPrefix}\n\nUser Input: ${userMsg.text}`;

    await streamLegalResponse(fullPrompt, systemInstruction, userMsg.files || [], (chunk) => {
        setSessions(prev => prev.map(s => {
            if (s.id !== currentId) return s;
            return { ...s, messages: s.messages.map(msg => msg.id === botMsgId ? { ...msg, text: msg.text + chunk } : msg) };
        }));
    });

    setSessions(prev => prev.map(s => {
        if (s.id !== currentId) return s;
        return { ...s, messages: s.messages.map(msg => msg.id === botMsgId ? { ...msg, isStreaming: false } : msg) };
    }));
    setIsLoading(false);
  };

  // --- Voice Logic ---
  const toggleVoiceMode = () => {
    if (isVoiceActive) {
        disconnectLiveSession();
        setIsVoiceActive(false);
        setVoiceMessageIds({user: null, bot: null});
    } else {
        setIsVoiceActive(true);
        const mode = activeSession?.mode || LegalMode.General;
        connectLiveSession(
            mode, 
            (status) => setVoiceStatus(status),
            handleVoiceTranscript
        );
    }
  };

  const handleVoiceTranscript = (text: string, sender: Sender, isFinal: boolean) => {
      setSessions(prev => prev);
      handleVoiceTranscriptWithRef(text, sender);
  };
  
  const activeSessionIdRef = useRef(activeSessionId);
  useEffect(() => { activeSessionIdRef.current = activeSessionId }, [activeSessionId]);
  
  const voiceMsgIdsRef = useRef<{user: string | null, bot: string | null}>({ user: null, bot: null });

  const handleVoiceTranscriptWithRef = (textChunk: string, sender: Sender) => {
      const currentId = activeSessionIdRef.current;
      if (!currentId) return;

      setSessions(prev => {
          const sessionIndex = prev.findIndex(s => s.id === currentId);
          if (sessionIndex === -1) return prev;
          
          const session = prev[sessionIndex];
          const msgs = [...session.messages];
          
          const trackId = sender === Sender.User ? voiceMsgIdsRef.current.user : voiceMsgIdsRef.current.bot;
          
          let updatedMsg: Message | null = null;
          
          if (trackId) {
              const existingIndex = msgs.findIndex(m => m.id === trackId);
              if (existingIndex !== -1) {
                  const existing = msgs[existingIndex];
                  updatedMsg = { ...existing, text: existing.text + textChunk };
                  msgs[existingIndex] = updatedMsg;
              }
          }

          if (!updatedMsg) {
              const newId = Date.now().toString() + Math.random().toString();
              updatedMsg = {
                  id: newId,
                  text: textChunk,
                  sender: sender,
                  timestamp: new Date(),
                  isStreaming: true 
              };
              msgs.push(updatedMsg);
              
              if (sender === Sender.User) {
                  voiceMsgIdsRef.current.user = newId;
                  voiceMsgIdsRef.current.bot = null; 
              } else {
                  voiceMsgIdsRef.current.bot = newId;
                  voiceMsgIdsRef.current.user = null;
              }
          }

          const newSessions = [...prev];
          newSessions[sessionIndex] = { ...session, messages: msgs, updatedAt: new Date() };
          return newSessions;
      });
  };

  if (!user) {
      return <AuthPortal onAuthSuccess={handleAuthSuccess} />;
  }

  if (showBoot) {
      return <CinematicBoot onComplete={() => setShowBoot(false)} />;
  }

  return (
    <div className="flex h-[100dvh] w-full bg-juris-bg text-juris-text font-sans relative overflow-hidden">
      <div className="bg-grid" />

      {/* Sidebar */}
      <div ref={sidebarRef} className={`fixed inset-y-0 left-0 z-40 transform transition-all duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] bg-black/60 backdrop-blur-xl border-r border-white/5 flex flex-col shadow-2xl ${showSidebar ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0 ${isSidebarCollapsed ? 'w-20' : 'w-72'} max-w-[85vw]`}>
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/5">
           <div className={`flex items-center transition-all ${isSidebarCollapsed ? 'justify-center w-full' : 'space-x-3'}`}>
               <ScaleIcon className="w-6 h-6 text-juris-gold shrink-0" />
               {!isSidebarCollapsed && <span className="text-lg font-serif font-bold tracking-widest text-white animate-scale-up">JURIS</span>}
           </div>
           {!isSidebarCollapsed && <button className="md:hidden text-gray-400 p-2" onClick={() => setShowSidebar(false)}><XIcon /></button>}
        </div>
        <button onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)} className="hidden md:flex absolute -right-3 top-20 bg-juris-panel border border-white/10 text-juris-gold rounded-full p-1 shadow-lg hover:scale-110 transition-transform z-50">
            <CollapseIcon collapsed={isSidebarCollapsed} />
        </button>
        <div className="p-4">
            <button onClick={() => createNewChat(LegalMode.General)} className={`w-full flex items-center justify-center space-x-2 bg-white/5 hover:bg-white/10 border border-white/10 text-gray-200 py-3 rounded-lg transition-all group ${isSidebarCollapsed ? 'px-0' : ''}`} title="New Matter">
                <PlusIcon />
                {!isSidebarCollapsed && <span className="text-sm font-medium">New Matter</span>}
            </button>
        </div>
        <div className="flex-1 overflow-y-auto px-3 pb-4 space-y-1">
            {!isSidebarCollapsed && <div className="text-[10px] font-bold text-juris-subtext uppercase tracking-widest mb-3 mt-2 px-2">Dockets</div>}
            {sortedSessions.map(session => (
                <div key={session.id} onClick={() => { setActiveSessionId(session.id); if (window.innerWidth < 768) setShowSidebar(false); }} className={`group flex flex-col px-3 py-2.5 rounded-lg cursor-pointer transition-all border ${activeSessionId === session.id ? 'bg-juris-gold/10 text-juris-gold border-juris-gold/20' : 'text-gray-400 hover:bg-white/5 hover:text-gray-200 border-transparent'} ${isSidebarCollapsed ? 'items-center' : ''}`}>
                    {isSidebarCollapsed ? <span className="text-xs font-bold">{session.title.substring(0,2).toUpperCase()}</span> : (
                        <>
                            {editingSessionId === session.id ? (
                                <input autoFocus value={editTitleValue} onChange={(e) => setEditTitleValue(e.target.value)} onBlur={saveTitle} onKeyDown={(e) => e.key === 'Enter' && saveTitle()} onClick={(e) => e.stopPropagation()} className="bg-black/50 border border-juris-gold/50 text-white text-xs px-2 py-1 rounded w-full outline-none" />
                            ) : (
                                <div className="flex flex-col">
                                    <div className="flex items-center overflow-hidden">
                                        {session.isPinned && <span className="mr-2 text-juris-gold"><PinIcon filled={true} /></span>}
                                        <span className="text-sm truncate">{session.title}</span>
                                    </div>
                                    <span className="text-[9px] font-bold text-juris-gold/50 uppercase tracking-widest mt-1">{session.mode}</span>
                                </div>
                            )}
                            <div className="hidden group-hover:flex items-center space-x-1 absolute right-2 top-2 bg-[#0A0A0A]/80 backdrop-blur-sm p-1 rounded">
                                <button onClick={(e) => togglePin(e, session.id)} className="p-1 hover:text-juris-gold"><PinIcon filled={session.isPinned} /></button>
                                <button onClick={(e) => startEditingSession(e, session)} className="p-1 hover:text-white"><EditIcon /></button>
                                <button onClick={(e) => deleteChat(e, session.id)} className="p-1 hover:text-red-400"><TrashIcon /></button>
                            </div>
                        </>
                    )}
                </div>
            ))}
        </div>
        
        {/* User Status */}
        <div className={`p-4 border-t border-white/5 ${isSidebarCollapsed ? 'flex justify-center' : ''}`}>
             <div className="flex items-center space-x-3 text-xs text-gray-500">
                <div className="w-8 h-8 rounded bg-white/10 flex items-center justify-center font-bold text-juris-gold">
                    {user.name.charAt(0)}
                </div>
                {!isSidebarCollapsed && (
                    <div className="flex flex-col overflow-hidden">
                        <span className="text-gray-300 truncate font-medium">{user.name}</span>
                        <span className="text-[10px] text-gray-600 truncate">{user.barNumber}</span>
                    </div>
                )}
             </div>
             {!isSidebarCollapsed && (
                 <button onClick={handleLogout} className="mt-2 text-[10px] text-red-500 hover:underline w-full text-left">Log Out</button>
             )}
        </div>
      </div>

      {showSidebar && <div className="fixed inset-0 bg-black/60 z-30 md:hidden backdrop-blur-sm" onClick={() => setShowSidebar(false)} />}

      {/* Voice Mode Overlay */}
      {isVoiceActive && (
          <div className="fixed inset-0 z-50 bg-[#050505] flex flex-col items-center justify-center animate-scale-up">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-juris-gold/5 via-black to-black opacity-80"></div>
              
              <div className="relative z-10 flex flex-col items-center h-full w-full justify-between py-16 px-6">
                  <div className="text-center space-y-2 mt-8">
                      <h2 className="text-2xl font-serif text-white tracking-widest uppercase">{currentMode}</h2>
                      <p className="text-juris-gold font-mono text-sm animate-pulse">{voiceStatus}</p>
                  </div>

                  {/* Visualizer */}
                  <div className="flex items-center justify-center space-x-3 h-32 w-full">
                      {[...Array(5)].map((_, i) => (
                          <div key={i} className="w-4 bg-juris-gold/80 rounded-full animate-pulse-slow" style={{ height: `${Math.random() * 100}%`, animationDuration: `${0.5 + Math.random()}s` }}></div>
                      ))}
                  </div>

                  <div className="flex flex-col items-center space-y-8 mb-8">
                       <button onClick={toggleVoiceMode} className="w-20 h-20 bg-red-900/20 border border-red-500/50 rounded-full flex items-center justify-center text-red-500 hover:bg-red-500 hover:text-white transition-all shadow-[0_0_30px_rgba(220,38,38,0.3)] transform hover:scale-110 active:scale-95">
                           <StopIcon />
                       </button>
                       <div className="max-w-md text-center px-4">
                            <p className="text-xs text-gray-500 font-mono">LIVE TRANSCRIPTION ACTIVE IN CHAT</p>
                       </div>
                  </div>
              </div>
          </div>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full relative z-10 bg-gradient-to-br from-[#050505] to-[#010101]">
        <header className="h-16 flex items-center justify-between px-4 md:px-6 border-b border-white/5 bg-black/20 backdrop-blur-sm">
          <div className="flex items-center">
             <button onClick={() => setShowSidebar(true)} className="md:hidden text-gray-300 mr-4 p-1"><MenuIcon /></button>
             <div className="flex items-baseline space-x-3">
                 <h2 className="text-sm font-bold text-juris-gold uppercase tracking-widest flex items-center gap-2">
                     {currentMode === LegalMode.Bench && <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"/>}
                     {currentMode}
                 </h2>
                 <p className="text-xs text-gray-500 uppercase tracking-wider hidden sm:inline-block truncate max-w-[200px]">| {activeSession?.title || "Untitled Matter"}</p>
             </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-3 md:p-8 space-y-6 scroll-smooth">
          <div className="max-w-3xl mx-auto space-y-8 pb-4">
            {activeSession?.messages.map((msg) => (
              <div key={msg.id} className={`flex w-full ${msg.sender === Sender.User ? 'justify-end' : 'justify-start'}`}>
                <div className={`flex flex-col max-w-[95%] md:max-w-[80%] ${msg.sender === Sender.User ? 'items-end' : 'items-start'}`}>
                    <div className="flex items-center mb-1.5 space-x-2">
                        {msg.sender === Sender.Bot ? <span className="text-[10px] text-juris-gold font-bold tracking-widest uppercase opacity-80">Juris Intelligence</span> : <span className="text-[10px] text-gray-500 font-bold tracking-widest uppercase opacity-80">User Command</span>}
                    </div>
                    
                    <div className={`relative group leading-relaxed shadow-lg backdrop-blur-md transition-all ${msg.sender === Sender.User ? 'bg-[#1A1A1A] border border-white/10 text-gray-100 rounded-2xl rounded-tr-sm p-3 md:p-4 text-sm shadow-[0_4px_20px_rgba(0,0,0,0.3)]' : 'bg-transparent text-gray-200 rounded-none pl-0 pt-0'}`}>
                        {/* Edit Button for User Messages */}
                        {msg.sender === Sender.User && !editingMessageId && (
                            <button onClick={() => startEditingMessage(msg)} className="absolute -left-8 top-2 opacity-100 md:opacity-0 group-hover:opacity-100 text-gray-500 hover:text-white transition-opacity p-2">
                                <EditIcon />
                            </button>
                        )}

                        {/* File Grid */}
                        {msg.files && msg.files.length > 0 && (
                            <div className="grid grid-cols-2 gap-2 mb-4">
                                {msg.files.map((file, idx) => (
                                    <div key={idx} className="relative group overflow-hidden rounded-lg border border-white/10 bg-black/50 aspect-square flex flex-col items-center justify-center">
                                        {file.type.startsWith('image/') ? (
                                            <img src={file.data} alt={file.name} className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
                                        ) : (
                                            <div className="flex flex-col items-center p-2 text-center z-10">
                                                <div className="w-10 h-10 bg-juris-gold/10 rounded-full flex items-center justify-center text-juris-gold mb-2"><PaperClipIcon /></div>
                                                <span className="text-[10px] text-gray-300 truncate w-full px-2">{file.name}</span>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                        
                        {/* Content Area (Text or Edit Mode) */}
                        {editingMessageId === msg.id ? (
                            <div className="flex flex-col space-y-2 min-w-[200px] md:min-w-[300px]">
                                <textarea 
                                    value={editMessageValue}
                                    onChange={(e) => setEditMessageValue(e.target.value)}
                                    className="bg-black/40 text-gray-200 p-2 rounded border border-white/20 text-sm focus:outline-none focus:border-juris-gold resize-none h-24"
                                />
                                <div className="flex justify-end space-x-2">
                                    <button onClick={cancelMessageEdit} className="p-2 text-red-400 hover:bg-white/10 rounded"><CloseIcon /></button>
                                    <button onClick={saveMessageEdit} className="p-2 text-green-400 hover:bg-white/10 rounded"><CheckIcon /></button>
                                </div>
                            </div>
                        ) : (
                            <div className={`markdown-content ${msg.sender === Sender.Bot ? 'text-[15px]' : ''}`}>
                                {msg.sender === Sender.Bot ? <ReactMarkdown>{msg.text}</ReactMarkdown> : msg.text}
                                {msg.isStreaming && <span className="inline-block w-1.5 h-4 ml-1 align-middle bg-juris-gold animate-pulse"/>}
                            </div>
                        )}
                    </div>
                </div>
              </div>
            ))}
            {isLoading && !activeSession?.messages[activeSession.messages.length - 1].isStreaming && <div className="flex justify-start w-full"><div className="ml-4 py-2"><LoadingDots /></div></div>}
            <div ref={messagesEndRef} />
          </div>
        </div>

        <div className="p-2 md:p-6 bg-transparent">
          <div className="max-w-3xl mx-auto relative bg-[#0A0A0A] border border-white/10 rounded-2xl shadow-2xl flex flex-col transition-all focus-within:border-juris-gold/30 focus-within:shadow-[0_0_30px_rgba(197,160,89,0.05)] overflow-hidden">
            
            {attachedFiles.length > 0 && (
              <div className="flex gap-2 overflow-x-auto bg-white/5 px-4 py-3 border-b border-white/5 scrollbar-thin">
                 {attachedFiles.map((file, idx) => (
                    <div key={idx} className="relative w-16 h-16 shrink-0 rounded-lg border border-white/10 overflow-hidden group">
                        {file.type.startsWith('image/') ? <img src={file.data} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-black flex items-center justify-center text-xs text-gray-500">DOC</div>}
                        <button onClick={() => removeAttachment(idx)} className="absolute top-0 right-0 bg-red-500 text-white w-5 h-5 flex items-center justify-center text-[10px]">✕</button>
                    </div>
                 ))}
              </div>
            )}

            <div className="flex items-end p-2 gap-1 md:gap-2 relative">
              <div className="relative" ref={menuRef}>
                  <button onClick={() => setShowModeMenu(!showModeMenu)} className={`p-3 md:p-3 rounded-full md:rounded-lg transition-colors ${showModeMenu ? 'text-juris-gold bg-white/5' : 'text-gray-500 hover:text-juris-gold hover:bg-white/5'}`}>
                    <PlusIcon />
                  </button>
                  {showModeMenu && (
                      <div className="absolute bottom-full mb-4 left-0 w-72 bg-[#111] border border-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.5)] rounded-lg overflow-hidden z-50 animate-scale-up origin-bottom-left">
                          <div className="px-4 py-3 text-[10px] font-bold text-gray-500 uppercase tracking-wider bg-black/40 border-b border-white/5">System Protocol</div>
                          <div className="max-h-80 overflow-y-auto">
                              {Object.values(LegalMode).map(mode => (
                                  <button key={mode} onClick={() => handleModeSelect(mode)} className={`w-full text-left px-4 py-3 text-sm flex flex-col hover:bg-white/5 transition-colors border-l-2 ${currentMode === mode ? 'border-juris-gold text-white bg-white/5' : 'border-transparent text-gray-400'}`}>
                                      <span className="font-medium">{mode}</span>
                                      <span className="text-[10px] text-gray-600 mt-0.5">{MODE_DESCRIPTIONS[mode]}</span>
                                  </button>
                              ))}
                          </div>
                      </div>
                  )}
              </div>

              <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept=".pdf,.doc,.docx,.txt,image/*" multiple />
              <button onClick={() => fileInputRef.current?.click()} className="p-3 text-gray-500 hover:text-white hover:bg-white/5 rounded-full md:rounded-lg transition-colors"><PaperClipIcon /></button>

              <textarea value={inputValue} onChange={(e) => setInputValue(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }}} placeholder="Legal instruction..." className="flex-1 bg-transparent border-none focus:ring-0 resize-none max-h-32 min-h-[44px] py-3 text-sm text-gray-200 placeholder-gray-600 font-sans min-w-0" rows={1} style={{ overflow: 'hidden' }} />
              
              {(currentMode === LegalMode.Argument || currentMode === LegalMode.General) && (
                <button onClick={toggleVoiceMode} className={`p-3 rounded-full transition-all ${isVoiceActive ? 'bg-red-500/20 text-red-500 animate-pulse' : 'text-gray-500 hover:text-juris-gold'}`}>
                    <MicIcon active={isVoiceActive} />
                </button>
              )}

              <button onClick={() => handleSend()} disabled={(!inputValue.trim() && attachedFiles.length === 0) || isLoading} className={`p-3 rounded-full md:rounded-lg transition-all duration-200 ${(!inputValue.trim() && attachedFiles.length === 0) || isLoading ? 'text-gray-600 cursor-not-allowed' : 'bg-juris-gold text-black hover:bg-white shadow-[0_0_15px_rgba(197,160,89,0.4)]'}`}>
                <SendIcon />
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;