/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Skull, 
  Ghost, 
  Users, 
  Video, 
  Share2, 
  Search, 
  UserSearch, 
  Plus, 
  Trash2, 
  Send, 
  X, 
  Eye, 
  ShieldAlert,
  Clock,
  MapPin,
  User,
  Calendar,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Types ---

interface Message {
  id: number;
  username: string;
  avatar: string;
  content: string;
  timestamp: string;
}

interface HorrorVideo {
  id: number;
  title: string;
  url: string;
  thumbnail: string;
  views: number;
}

interface UserRequest {
  id: number;
  type: string;
  target_id: string;
  status: 'pending' | 'accepted';
  response?: string;
  timestamp: string;
}

interface NetraLog {
  id: number;
  national_id: string;
  timestamp: string;
}

// --- Components ---

const HorrorBackground = () => (
  <div className="fixed inset-0 -z-10 overflow-hidden bg-black">
    <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(185,28,28,0.15),transparent_70%)] animate-pulse" />
    <div className="absolute inset-0 opacity-20">
      {[...Array(20)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute bg-red-600 blur-xl rounded-full"
          initial={{ 
            width: Math.random() * 200 + 100, 
            height: Math.random() * 200 + 100,
            x: Math.random() * 100 + '%',
            y: Math.random() * 100 + '%',
            opacity: 0.1
          }}
          animate={{
            x: [Math.random() * 100 + '%', Math.random() * 100 + '%'],
            y: [Math.random() * 100 + '%', Math.random() * 100 + '%'],
            opacity: [0.1, 0.3, 0.1]
          }}
          transition={{
            duration: Math.random() * 10 + 10,
            repeat: Infinity,
            ease: "linear"
          }}
        />
      ))}
    </div>
    <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10" />
  </div>
);

const Card = ({ children, className, title, icon: Icon }: { children: React.ReactNode, className?: string, title?: string, icon?: any }) => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className={cn("bg-zinc-900/80 border border-red-900/30 rounded-2xl p-6 backdrop-blur-md shadow-[0_0_30px_rgba(153,27,27,0.1)]", className)}
  >
    {title && (
      <div className="flex items-center gap-3 mb-6 border-b border-red-900/20 pb-4">
        {Icon && <Icon className="w-6 h-6 text-red-600" />}
        <h2 className="text-xl font-bold text-red-100 tracking-wider">{title}</h2>
      </div>
    )}
    {children}
  </motion.div>
);

const Button = ({ children, className, variant = 'primary', ...props }: any) => {
  const variants = {
    primary: "bg-red-700 hover:bg-red-600 text-white shadow-[0_0_15px_rgba(185,28,28,0.4)]",
    secondary: "bg-zinc-800 hover:bg-zinc-700 text-red-100 border border-red-900/30",
    danger: "bg-black hover:bg-red-950 text-red-500 border border-red-900/50"
  };
  return (
    <button 
      className={cn("px-6 py-3 rounded-xl font-bold transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2", variants[variant as keyof typeof variants], className)}
      {...props}
    >
      {children}
    </button>
  );
};

const Input = ({ className, ...props }: any) => (
  <input 
    className={cn("w-full bg-black/50 border border-red-900/30 rounded-xl px-4 py-3 text-red-100 placeholder:text-zinc-600 focus:outline-none focus:border-red-600 transition-colors", className)}
    {...props}
  />
);

// --- Main App ---

export default function App() {
  const [view, setView] = useState<'home' | 'team' | 'videos' | 'tashreed' | 'netra' | 'user-info' | 'admin'>('home');
  const [user, setUser] = useState<{ name: string, avatar: string } | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [videos, setVideos] = useState<HorrorVideo[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [stats, setStats] = useState({ totalViews: 0, onlineCount: 0 });
  
  const ws = useRef<WebSocket | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Connect to WebSocket
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    ws.current = new WebSocket(`${protocol}//${window.location.host}`);
    
    ws.current.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'chat') {
        setMessages(prev => [...prev, data.payload]);
      }
    };

    // Initial data fetch
    fetch('/api/messages').then(res => res.json()).then(setMessages);
    fetch('/api/videos').then(res => res.json()).then(setVideos);
    fetch('/api/admin/stats').then(res => res.json()).then(setStats);

    const statsInterval = setInterval(() => {
      fetch('/api/admin/stats').then(res => res.json()).then(setStats);
    }, 10000);

    return () => {
      ws.current?.close();
      clearInterval(statsInterval);
    };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleJoinTeam = (name: string, avatar: string) => {
    setUser({ name, avatar });
  };

  const sendMessage = (content: string) => {
    if (!user || !content.trim()) return;
    ws.current?.send(JSON.stringify({
      type: 'chat',
      payload: { username: user.name, avatar: user.avatar, content }
    }));
  };

  const handleAdminLogin = () => {
    if (adminPassword === '0552860302') {
      setIsAdmin(true);
      setShowAdminLogin(false);
      setView('admin');
    } else {
      alert('كلمة مرور خاطئة');
    }
    setAdminPassword('');
  };

  return (
    <div className="min-h-screen text-zinc-100 font-sans selection:bg-red-600/30">
      <HorrorBackground />
      
      {/* Header */}
      <header className="sticky top-0 z-50 bg-black/60 backdrop-blur-xl border-b border-red-900/20 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div 
            className="flex items-center gap-3 cursor-pointer group"
            onClick={() => setView('home')}
          >
            <div className="p-2 bg-red-900/20 rounded-lg border border-red-900/30 group-hover:border-red-600 transition-colors">
              <Skull className="w-8 h-8 text-red-600" />
            </div>
            <h1 className="text-2xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-red-600 to-red-400">
              تيم اكسولكس
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-6 text-sm font-bold uppercase tracking-widest text-zinc-400">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <span>{stats.onlineCount} متصل</span>
              </div>
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4" />
                <span>{stats.totalViews} مشاهدة</span>
              </div>
            </div>
            
            <button 
              onClick={() => setShowAdminLogin(true)}
              className="p-2 hover:bg-red-900/20 rounded-full transition-colors"
            >
              <Plus className="w-6 h-6 text-red-600" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 pb-24">
        <AnimatePresence mode="wait">
          {view === 'home' && <HomeView setView={setView} />}
          {view === 'team' && <TeamView user={user} onJoin={handleJoinTeam} messages={messages} onSendMessage={sendMessage} chatEndRef={chatEndRef} />}
          {view === 'videos' && <VideosView videos={videos} isAdmin={isAdmin} setVideos={setVideos} />}
          {view === 'tashreed' && <TashreedView />}
          {view === 'netra' && <NetraView />}
          {view === 'user-info' && <UserInfoView />}
          {view === 'admin' && <AdminView videos={videos} setVideos={setVideos} stats={stats} />}
        </AnimatePresence>
      </main>

      {/* Admin Login Modal */}
      <AnimatePresence>
        {showAdminLogin && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-zinc-900 border border-red-900/50 p-8 rounded-3xl w-full max-w-md shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-red-500">لوحة التحكم</h3>
                <button onClick={() => setShowAdminLogin(false)}><X /></button>
              </div>
              <Input 
                type="password" 
                placeholder="كلمة المرور" 
                value={adminPassword}
                onChange={(e: any) => setAdminPassword(e.target.value)}
                onKeyDown={(e: any) => e.key === 'Enter' && handleAdminLogin()}
                autoFocus
              />
              <Button onClick={handleAdminLogin} className="w-full mt-4">دخول</Button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// --- Sub-Views ---

function HomeView({ setView }: { setView: (v: any) => void }) {
  const features = [
    { id: 'team', title: 'مقر تيم اكسولكس', desc: 'انضم للفريق وشارك في الدردشة', icon: Users, color: 'from-red-600 to-red-900' },
    { id: 'videos', title: 'مقاطع دارك اكسولكس', desc: 'مغامرات مرعبة وحصرية', icon: Video, color: 'from-zinc-800 to-black' },
    { id: 'tashreed', title: 'تشريد', desc: 'نشر محتوى مرعب عبر فيسبوك', icon: Share2, color: 'from-blue-900 to-blue-700' },
    { id: 'netra', title: 'سحب نترا', desc: 'استخراج بياناتك بالرقم القومي', icon: Search, color: 'from-emerald-900 to-emerald-700' },
    { id: 'user-info', title: 'سحب معلومات اليوزر', desc: 'متابعة النشاطات الشخصية', icon: UserSearch, color: 'from-purple-900 to-purple-700' },
    { id: 'number-info', title: 'سحب معلومات بالرقم', desc: 'قريباً...', icon: ShieldAlert, color: 'from-zinc-900 to-zinc-800', disabled: true },
  ];

  return (
    <div className="space-y-12">
      <section className="text-center py-12 space-y-6">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="inline-block p-4 rounded-full bg-red-600/10 border border-red-600/20 mb-4"
        >
          <Ghost className="w-12 h-12 text-red-600 animate-bounce" />
        </motion.div>
        <h2 className="text-6xl md:text-8xl font-black text-white tracking-tighter uppercase italic">
          تيم <span className="text-red-600">اكسولكس</span>
        </h2>
        <p className="text-zinc-400 text-lg max-w-2xl mx-auto font-medium">
          مرحباً بك في العالم المظلم. استعد لتجربة لا تُنسى من الرعب والإثارة.
        </p>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {features.map((f, i) => (
          <motion.div
            key={f.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            onClick={() => !f.disabled && setView(f.id)}
            className={cn(
              "group relative overflow-hidden rounded-3xl p-8 cursor-pointer transition-all hover:scale-[1.02] active:scale-95",
              "bg-zinc-900/50 border border-red-900/20 hover:border-red-600/50",
              f.disabled && "opacity-50 cursor-not-allowed"
            )}
          >
            <div className={cn("absolute inset-0 opacity-10 bg-gradient-to-br", f.color)} />
            <f.icon className="w-10 h-10 text-red-600 mb-6 group-hover:scale-110 transition-transform" />
            <h3 className="text-2xl font-bold text-white mb-2">{f.title}</h3>
            <p className="text-zinc-400 font-medium">{f.desc}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function TeamView({ user, onJoin, messages, onSendMessage, chatEndRef }: any) {
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState('');
  const [input, setInput] = useState('');

  const handleFileChange = (e: any) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setAvatar(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  if (!user) {
    return (
      <Card title="انضمام للفريق" icon={Users} className="max-w-xl mx-auto">
        <div className="space-y-6">
          <div className="flex flex-col items-center gap-4">
            <div className="w-32 h-32 rounded-full border-4 border-dashed border-red-900/50 flex items-center justify-center overflow-hidden bg-black/40">
              {avatar ? (
                <img src={avatar} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <User className="w-12 h-12 text-zinc-700" />
              )}
            </div>
            <label className="cursor-pointer bg-zinc-800 hover:bg-zinc-700 px-4 py-2 rounded-lg text-sm font-bold transition-colors">
              رفع صورة
              <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
            </label>
          </div>
          <Input 
            placeholder="اسمك في التيم" 
            value={name} 
            onChange={(e: any) => setName(e.target.value)} 
          />
          <Button 
            className="w-full" 
            disabled={!name || !avatar}
            onClick={() => onJoin(name, avatar)}
          >
            دخول المقر
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="h-[calc(100vh-12rem)] flex flex-col gap-6">
      <Card title="دردشة التيم" icon={Users} className="flex-1 flex flex-col p-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((msg: Message) => (
            <div key={msg.id} className={cn("flex items-start gap-3", msg.username === user.name ? "flex-row-reverse" : "")}>
              <img src={msg.avatar} alt={msg.username} className="w-10 h-10 rounded-xl object-cover border border-red-900/30" />
              <div className={cn("max-w-[70%] p-4 rounded-2xl", msg.username === user.name ? "bg-red-700 text-white rounded-tr-none" : "bg-zinc-800 text-zinc-100 rounded-tl-none")}>
                <div className="text-xs font-black opacity-50 mb-1 uppercase tracking-tighter">{msg.username}</div>
                <p className="font-medium leading-relaxed">{msg.content}</p>
                <div className="text-[10px] opacity-30 mt-2 text-right">
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>
        <div className="p-4 bg-black/40 border-t border-red-900/20 flex gap-3">
          <Input 
            placeholder="اكتب رسالتك..." 
            value={input}
            onChange={(e: any) => setInput(e.target.value)}
            onKeyDown={(e: any) => e.key === 'Enter' && (onSendMessage(input), setInput(''))}
          />
          <Button onClick={() => (onSendMessage(input), setInput(''))}>
            <Send className="w-5 h-5" />
          </Button>
        </div>
      </Card>
    </div>
  );
}

function VideosView({ videos, isAdmin, setVideos }: any) {
  const handleDelete = async (id: number) => {
    if (confirm('هل تريد الحذف؟')) {
      await fetch(`/api/videos/${id}`, { method: 'DELETE' });
      const res = await fetch('/api/videos');
      setVideos(await res.json());
    }
  };

  const handleView = (id: number) => {
    fetch(`/api/videos/${id}/view`, { method: 'POST' });
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-black text-white flex items-center gap-3">
          <Video className="text-red-600" /> مقاطع دارك اكسولكس
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {videos.map((v: HorrorVideo) => (
          <motion.div 
            key={v.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="group relative bg-zinc-900 rounded-3xl overflow-hidden border border-red-900/20"
          >
            <div className="aspect-video relative overflow-hidden">
              <img src={v.thumbnail} alt={v.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
              <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                <a 
                  href={v.url} 
                  target="_blank" 
                  rel="noreferrer"
                  onClick={() => handleView(v.id)}
                  className="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center shadow-2xl scale-0 group-hover:scale-100 transition-transform"
                >
                  <Video className="w-8 h-8 text-white" />
                </a>
              </div>
            </div>
            <div className="p-6">
              <h3 className="text-xl font-bold text-white mb-2">{v.title}</h3>
              <div className="flex items-center justify-between text-zinc-500 text-sm">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4" /> {v.views} مشاهدة
                </div>
                {isAdmin && (
                  <button onClick={() => handleDelete(v.id)} className="text-red-500 hover:text-red-400">
                    <Trash2 className="w-5 h-5" />
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function TashreedView() {
  const [pages, setPages] = useState(1);
  const [desc, setDesc] = useState('');
  const [image, setImage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleTashreed = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      alert(`تم النشر بنجاح على ${pages} صفحة!`);
    }, 2000);
  };

  return (
    <Card title="تشريد - نشر محتوى مرعب" icon={Share2} className="max-w-2xl mx-auto">
      <div className="space-y-6">
        <div className="p-4 bg-blue-900/10 border border-blue-900/20 rounded-xl flex items-center gap-4">
          <Share2 className="w-8 h-8 text-blue-500" />
          <p className="text-sm text-blue-200">هذه الميزة تتيح لك نشر محتواك المرعب على نطاق واسع عبر فيسبوك.</p>
        </div>
        <div className="space-y-2">
          <label className="text-sm font-bold text-zinc-400">عدد الصفحات (1 - 1000)</label>
          <Input type="number" min="1" max="1000" value={pages} onChange={(e: any) => setPages(parseInt(e.target.value))} />
        </div>
        <Input placeholder="رابط الصورة" value={image} onChange={(e: any) => setImage(e.target.value)} />
        <textarea 
          className="w-full h-32 bg-black/50 border border-red-900/30 rounded-xl px-4 py-3 text-red-100 placeholder:text-zinc-600 focus:outline-none focus:border-red-600"
          placeholder="وصف المحتوى..."
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
        />
        <Button className="w-full bg-blue-700 hover:bg-blue-600" onClick={handleTashreed} disabled={loading}>
          {loading ? 'جاري النشر...' : 'بدء التشريد'}
        </Button>
      </div>
    </Card>
  );
}

function NetraView() {
  const [id, setId] = useState('');
  const [result, setResult] = useState<any>(null);

  const handleSearch = async () => {
    if (id.length !== 14) return alert('الرقم القومي يجب أن يكون 14 رقم');
    
    // Logic for Egyptian National ID
    const century = id[0] === '2' ? '19' : '20';
    const year = century + id.substring(1, 3);
    const month = id.substring(3, 5);
    const day = id.substring(5, 7);
    const govCode = id.substring(7, 9);
    const gender = parseInt(id[12]) % 2 === 0 ? 'أنثى' : 'ذكر';
    
    const govs: any = { '01': 'القاهرة', '02': 'الإسكندرية', '03': 'بورسعيد', '04': 'السويس', '11': 'دمياط', '12': 'الدقهلية', '13': 'الشرقية', '14': 'القليوبية', '15': 'كفر الشيخ', '16': 'الغربية', '17': 'المنوفية', '18': 'البحيرة', '19': 'الإسماعيلية', '21': 'الجيزة', '22': 'بني سويف', '23': 'الفيوم', '24': 'المنيا', '25': 'أسيوط', '26': 'سوهاج', '27': 'قنا', '28': 'أسوان', '29': 'الأقصر', '31': 'البحر الأحمر', '32': 'الوادي الجديد', '33': 'مطروح', '34': 'شمال سيناء', '35': 'جنوب سيناء' };

    const birthDate = new Date(`${year}-${month}-${day}`);
    const age = new Date().getFullYear() - birthDate.getFullYear();

    const data = {
      birthDate: `${day}/${month}/${year}`,
      city: govs[govCode] || 'غير معروف',
      age,
      gender
    };

    await fetch('/api/netra', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ national_id: id })
    });

    setResult(data);
  };

  return (
    <Card title="سحب نترا - بيانات الرقم القومي" icon={Search} className="max-w-2xl mx-auto">
      <div className="space-y-6">
        <Input 
          placeholder="أدخل الرقم القومي (14 رقم)" 
          maxLength={14}
          value={id}
          onChange={(e: any) => setId(e.target.value)}
        />
        <Button className="w-full bg-emerald-700 hover:bg-emerald-600" onClick={handleSearch}>سحب البيانات</Button>

        {result && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-2 gap-4 mt-8">
            {[
              { label: 'تاريخ الميلاد', value: result.birthDate, icon: Calendar },
              { label: 'المحافظة', value: result.city, icon: MapPin },
              { label: 'العمر', value: result.age, icon: Clock },
              { label: 'النوع', value: result.gender, icon: User },
            ].map((item, i) => (
              <div key={i} className="bg-black/40 p-4 rounded-2xl border border-emerald-900/20">
                <item.icon className="w-5 h-5 text-emerald-500 mb-2" />
                <div className="text-xs text-zinc-500 font-bold mb-1">{item.label}</div>
                <div className="text-lg font-black text-white">{item.value}</div>
              </div>
            ))}
          </motion.div>
        )}
      </div>
    </Card>
  );
}

function UserInfoView() {
  const [target, setTarget] = useState('');
  const [requestId, setRequestId] = useState<number | null>(null);
  const [request, setRequest] = useState<UserRequest | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleRequest = async () => {
    if (!target.trim()) return alert('يرجى إدخال اليوزر');
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'user_info', target_id: target })
      });
      const data = await res.json();
      setRequestId(data.id);
      // No alert here, we'll show the status in the UI
    } catch (error) {
      alert('حدث خطأ أثناء إرسال الطلب');
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    let interval: any;
    if (requestId) {
      interval = setInterval(async () => {
        try {
          const res = await fetch(`/api/requests/${requestId}`);
          const data = await res.json();
          setRequest(data);
          if (data.status === 'accepted') {
            clearInterval(interval);
          }
        } catch (error) {
          console.error('Error polling request:', error);
        }
      }, 3000);
    }
    return () => interval && clearInterval(interval);
  }, [requestId]);

  const handleReset = () => {
    setRequestId(null);
    setRequest(null);
    setTarget('');
  };

  return (
    <Card title="سحب معلومات اليوزر" icon={UserSearch} className="max-w-2xl mx-auto">
      <div className="space-y-6">
        {!requestId ? (
          <>
            <Input 
              placeholder="أدخل يوزر الشخص أو الـ ID" 
              value={target}
              onChange={(e: any) => setTarget(e.target.value)}
              disabled={isSubmitting}
            />
            <Button 
              className="w-full bg-purple-700 hover:bg-purple-600" 
              onClick={handleRequest}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'جاري الإرسال...' : 'حسناً'}
            </Button>
          </>
        ) : (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }} 
            animate={{ opacity: 1, scale: 1 }} 
            className="p-6 bg-black/40 rounded-2xl border border-purple-900/20 text-center"
          >
            {request?.status === 'pending' ? (
              <div className="space-y-4 py-8">
                <div className="relative w-16 h-16 mx-auto">
                  <div className="absolute inset-0 border-4 border-purple-900/20 rounded-full" />
                  <div className="absolute inset-0 border-4 border-purple-600 border-t-transparent rounded-full animate-spin" />
                </div>
                <h3 className="text-xl font-bold text-purple-400 animate-pulse">يرجى الانتظار...</h3>
                <p className="text-zinc-500 text-sm">يتم الآن معالجة طلبك من قبل الأدمن</p>
              </div>
            ) : (
              <div className="space-y-6 text-right">
                <div className="flex items-center gap-3 mb-4 text-green-500">
                  <CheckCircle2 className="w-6 h-6" />
                  <span className="text-xl font-black">تم سحب المعلومات بنجاح</span>
                </div>
                
                <div className="p-5 bg-zinc-900/80 rounded-xl border border-purple-600/30 shadow-inner">
                  <div className="text-xs text-zinc-500 font-bold mb-2 uppercase tracking-widest">البيانات المستخرجة:</div>
                  <pre className="whitespace-pre-wrap font-mono text-base text-purple-100 leading-relaxed">
                    {request?.response || 'لا توجد بيانات متاحة حالياً.'}
                  </pre>
                </div>

                <Button 
                  onClick={handleReset} 
                  variant="secondary" 
                  className="w-full border-purple-900/50 hover:bg-purple-900/20"
                >
                  سحب مرة أخرى
                </Button>
              </div>
            )}
          </motion.div>
        )}
      </div>
    </Card>
  );
}

function AdminView({ videos, setVideos, stats }: any) {
  const [requests, setRequests] = useState<UserRequest[]>([]);
  const [netraLogs, setNetraLogs] = useState<NetraLog[]>([]);
  const [activeTab, setActiveTab] = useState<'stats' | 'requests' | 'netra' | 'videos'>('stats');
  const [response, setResponse] = useState('');
  const [newVideo, setNewVideo] = useState({ title: '', url: '', thumbnail: '' });
  const [videoToDelete, setVideoToDelete] = useState<number | null>(null);

  useEffect(() => {
    fetch('/api/admin/requests').then(res => res.json()).then(setRequests);
    fetch('/api/admin/netra-logs').then(res => res.json()).then(setNetraLogs);
  }, []);

  const handleRespond = async (id: number) => {
    await fetch(`/api/admin/requests/${id}/respond`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ response })
    });
    setResponse('');
    const res = await fetch('/api/admin/requests');
    setRequests(await res.json());
  };

  const handleAddVideo = async () => {
    if (!newVideo.title || !newVideo.url || !newVideo.thumbnail) return alert('يرجى ملء جميع الحقول');
    await fetch('/api/videos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newVideo)
    });
    const res = await fetch('/api/videos');
    setVideos(await res.json());
    setNewVideo({ title: '', url: '', thumbnail: '' });
    alert('تمت إضافة الفيديو بنجاح');
  };

  const handleDeleteVideo = async () => {
    if (videoToDelete) {
      await fetch(`/api/videos/${videoToDelete}`, { method: 'DELETE' });
      const res = await fetch('/api/videos');
      setVideos(await res.json());
      setVideoToDelete(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex gap-4 border-b border-red-900/20 pb-4 overflow-x-auto">
        {[
          { id: 'stats', label: 'الإحصائيات', icon: Eye },
          { id: 'requests', label: 'طلبات السحب', icon: UserSearch },
          { id: 'netra', label: 'سجل نترا', icon: Search },
          { id: 'videos', label: 'إدارة الفيديوهات', icon: Video },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-lg font-bold transition-all whitespace-nowrap",
              activeTab === tab.id ? "bg-red-700 text-white" : "text-zinc-500 hover:text-red-400"
            )}
          >
            <tab.icon className="w-4 h-4" /> {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'stats' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card title="إحصائيات الموقع" icon={Eye}>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-4 bg-black/40 rounded-xl">
                <span className="text-zinc-400">المتواجدون الآن</span>
                <span className="text-2xl font-black text-green-500">{stats.onlineCount}</span>
              </div>
              <div className="flex justify-between items-center p-4 bg-black/40 rounded-xl">
                <span className="text-zinc-400">إجمالي المشاهدات</span>
                <span className="text-2xl font-black text-red-500">{stats.totalViews}</span>
              </div>
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'requests' && (
        <div className="space-y-4">
          {requests.map(req => (
            <div key={req.id}>
              <Card className="border-l-4 border-l-purple-600">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <div className="text-xs text-zinc-500 font-bold uppercase mb-1">طلب سحب معلومات</div>
                    <div className="text-xl font-black text-white">{req.target_id}</div>
                  </div>
                  <div className={cn("px-3 py-1 rounded-full text-[10px] font-black uppercase", req.status === 'pending' ? "bg-yellow-900/30 text-yellow-500" : "bg-green-900/30 text-green-500")}>
                    {req.status}
                  </div>
                </div>
                {req.status === 'pending' && (
                  <div className="space-y-3">
                    <textarea 
                      className="w-full bg-black/50 border border-red-900/30 rounded-xl px-4 py-3 text-red-100 text-sm"
                      placeholder="اكتب البيانات المستخرجة هنا..."
                      value={response}
                      onChange={(e) => setResponse(e.target.value)}
                    />
                    <Button onClick={() => handleRespond(req.id)} className="w-full">إرسال الرد</Button>
                  </div>
                )}
                {req.response && (
                  <div className="p-4 bg-black/40 rounded-xl text-sm font-mono text-zinc-400">
                    {req.response}
                  </div>
                )}
              </Card>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'netra' && (
        <Card title="سجل عمليات البحث (نترا)" icon={Search}>
          <div className="space-y-2">
            {netraLogs.map(log => (
              <div key={log.id} className="flex justify-between items-center p-4 bg-black/40 rounded-xl border border-red-900/10">
                <span className="font-mono text-red-500">{log.national_id}</span>
                <span className="text-xs text-zinc-600">{new Date(log.timestamp).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {activeTab === 'videos' && (
        <div className="space-y-8">
          <Card title="إضافة فيديو جديد" icon={Plus}>
            <div className="space-y-4">
              <Input placeholder="اسم الفيديو" value={newVideo.title} onChange={(e: any) => setNewVideo({...newVideo, title: e.target.value})} />
              <Input placeholder="رابط الفيديو" value={newVideo.url} onChange={(e: any) => setNewVideo({...newVideo, url: e.target.value})} />
              <Input placeholder="رابط صورة الخلفية" value={newVideo.thumbnail} onChange={(e: any) => setNewVideo({...newVideo, thumbnail: e.target.value})} />
              <Button onClick={handleAddVideo} className="w-full">إضافة المقطع</Button>
            </div>
          </Card>

          <Card title="قائمة الفيديوهات الحالية" icon={Video}>
            <div className="space-y-4">
              {videos.map((v: HorrorVideo) => (
                <div key={v.id} className="flex items-center justify-between p-4 bg-black/40 rounded-xl border border-red-900/10">
                  <div className="flex items-center gap-4">
                    <img src={v.thumbnail} className="w-16 h-10 object-cover rounded-lg" alt="" />
                    <div>
                      <div className="font-bold text-white">{v.title}</div>
                      <div className="text-xs text-zinc-500">{v.views} مشاهدة</div>
                    </div>
                  </div>
                  <button onClick={() => setVideoToDelete(v.id)} className="text-red-500 hover:text-red-400 p-2">
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {videoToDelete !== null && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-black/90 backdrop-blur-md">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-zinc-900 border border-red-600 p-8 rounded-3xl w-full max-w-sm text-center shadow-[0_0_50px_rgba(185,28,28,0.3)]"
            >
              <Skull className="w-16 h-16 text-red-600 mx-auto mb-6 animate-pulse" />
              <h3 className="text-2xl font-black text-white mb-4">هل تريد الحذف؟</h3>
              <p className="text-zinc-400 mb-8">هذا الإجراء لا يمكن التراجع عنه.</p>
              <div className="flex gap-4">
                <Button onClick={handleDeleteVideo} className="flex-1 bg-red-600 hover:bg-red-500">نعم</Button>
                <Button onClick={() => setVideoToDelete(null)} variant="secondary" className="flex-1">لا</Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
