import React, { useState, useEffect, useRef } from 'react';
import { supabase } from './supabaseClient';

export default function App() {
  const [session, setSession] = useState(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    // 1. Check for active session
    if (supabase) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        setSession(session);
      });

      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        setSession(session);
      });

      return () => subscription.unsubscribe();
    }
  }, []);

  useEffect(() => {
    // 2. Real-time Subscription for Chat
    if (!supabase) return;
    
    const channel = supabase
      .channel('public:messages')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
        setMessages((prev) => [...prev, payload.new]);
      })
      .subscribe();

    // Load initial messages
    const fetchMessages = async () => {
      const { data } = await supabase.from('messages').select('*').order('created_at', { ascending: true });
      if (data) setMessages(data);
    };
    fetchMessages();

    return () => supabase.removeChannel(channel);
  }, []);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, chatOpen]);

  const handleAuth = async (type) => {
    setLoading(true);
    if (!supabase) return alert("Missing Supabase Keys!");
    
    const { error } = type === 'login' 
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password });
      
    setLoading(false);
    if (error) alert(error.message);
    else if (type === 'signup') alert("Check your email to confirm!");
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !session) return;
    await supabase.from('messages').insert([{ 
      content: newMessage, 
      sender_email: session.user.email 
    }]);
    setNewMessage("");
  };

  // --- LOGIN SCREEN ---
  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="bg-white p-8 rounded-lg shadow-md w-full max-w-sm border border-gray-200">
          <h1 className="text-4xl font-bold italic text-center mb-8 tracking-tighter">Vybe</h1>
          <div className="space-y-4">
            <input 
              className="w-full border bg-gray-50 px-3 py-2 text-sm rounded focus:outline-none focus:border-gray-400"
              placeholder="Email"
              value={email} onChange={e => setEmail(e.target.value)}
            />
            <input 
              className="w-full border bg-gray-50 px-3 py-2 text-sm rounded focus:outline-none focus:border-gray-400"
              type="password" placeholder="Password"
              value={password} onChange={e => setPassword(e.target.value)}
            />
            <button 
              onClick={() => handleAuth('login')}
              disabled={loading}
              className="w-full bg-instablue text-white font-semibold py-1.5 rounded text-sm hover:bg-blue-600 transition disabled:opacity-50"
            >
              {loading ? "Loading..." : "Log In"}
            </button>
            <div className="text-center text-xs text-gray-400 font-bold">OR</div>
            <button 
              onClick={() => handleAuth('signup')}
              disabled={loading}
              className="w-full text-instablue font-semibold text-sm hover:text-blue-700 transition"
            >
              Sign Up
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- MAIN APP ---
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navbar */}
      <nav className="fixed top-0 w-full bg-white border-b z-50 h-14 flex items-center justify-around">
        <h1 className="text-xl font-bold italic tracking-tighter">Vybe</h1>
        <button onClick={() => supabase.auth.signOut()} className="text-xs font-bold text-gray-400 hover:text-red-500">LOGOUT</button>
      </nav>

      {/* Feed */}
      <main className="pt-20 pb-10 max-w-md mx-auto px-4 space-y-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-white border rounded-sm">
            <div className="p-3 flex items-center space-x-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-yellow-400 to-fuchsia-600 p-0.5">
                <div className="w-full h-full bg-white rounded-full p-0.5">
                  <img src={`https://i.pravatar.cc/150?u=${i}`} alt="avatar" className="rounded-full" />
                </div>
              </div>
              <span className="text-sm font-semibold">vybe_user_{i}</span>
            </div>
            <img src={`https://picsum.photos/600/600?random=${i}`} alt="feed" className="w-full" />
            <div className="p-3">
              <p className="text-sm"><span className="font-bold">vybe_user_{i}</span> Loving the new Global update! 🌍 #Vybe</p>
            </div>
          </div>
        ))}
      </main>

      {/* Floating Chat */}
      <div className="fixed bottom-6 right-6 z-50">
        {!chatOpen ? (
          <button 
            onClick={() => setChatOpen(true)}
            className="bg-instablue text-white p-4 rounded-full shadow-xl hover:scale-105 transition-transform"
          >
            💬
          </button>
        ) : (
          <div className="bg-white w-80 h-96 rounded-xl shadow-2xl border flex flex-col overflow-hidden animate-in slide-in-from-bottom-5 fade-in duration-300">
            <div className="p-3 border-b flex justify-between items-center bg-gray-50">
              <span className="font-bold text-sm">Vybe Direct</span>
              <button onClick={() => setChatOpen(false)} className="text-gray-500 hover:text-black">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2 bg-white">
              {messages.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.sender_email === session.user.email ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] px-3 py-2 rounded-2xl text-xs ${msg.sender_email === session.user.email ? 'bg-instablue text-white' : 'bg-gray-100 text-gray-800'}`}>
                    {msg.content}
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>
            <div className="p-3 border-t flex gap-2">
              <input 
                className="flex-1 bg-gray-100 rounded-full px-4 py-2 text-xs focus:outline-none"
                placeholder="Message..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
              />
              <button onClick={sendMessage} className="text-instablue font-bold text-xs">Send</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}