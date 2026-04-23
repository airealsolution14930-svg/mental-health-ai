"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";

export default function ChatPage() {
  const [user, setUser] = useState<any>(null);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<{ role: string; content: string }[]>([
    {
      role: "ai",
      content: "Hi, I’m here with you. Tell me what’s on your mind today."
    }
  ]);
  const [character, setCharacter] = useState("Calm Friend");
  const [mood, setMood] = useState("");
  const [moodNote, setMoodNote] = useState("");
  const [moodHistory, setMoodHistory] = useState<any[]>([]);
  const [savingMood, setSavingMood] = useState(false);

  useEffect(() => {
    // Check initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) {
      setMessages([{ role: "ai", content: "Please sign in to save your chat history and start talking." }]);
      return;
    }

    const fetchHistory = async () => {
      // Fetch Chat Messages
      const { data: msgData } = await supabase
        .from("messages")
        .select("role, content")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true });

      if (msgData && msgData.length > 0) {
        setMessages(msgData);
      }

      // Fetch Mood History
      const { data: moodData } = await supabase
        .from("moods")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { descending: true })
        .limit(7);

      if (moodData) {
        setMoodHistory(moodData);
      }
    };

    fetchHistory();
  }, [user]);

  const saveMood = async () => {
    if (!mood || !user) return;
    setSavingMood(true);

    const { error } = await supabase.from("moods").insert([
      { user_id: user.id, mood, note: moodNote }
    ]);

    if (!error) {
      setMood("");
      setMoodNote("");
      // Refresh history
      const { data } = await supabase
        .from("moods")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { descending: true })
        .limit(7);
      if (data) setMoodHistory(data);
    }
    setSavingMood(false);
  };

  const handleLogin = async () => {
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin
      }
    });
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const sendMessage = async () => {
    if (!input.trim()) return;

    const userText = input;
    setMessages((prev) => [...prev, { role: "user", content: userText }]);
    setInput("");

    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: userText,
        character,
        userId: user?.id, // Send current user ID
      }),
    });

    const data = await res.json();

    setMessages((prev) => [...prev, { role: "ai", content: data.reply }]);
  };

  return (
    <div style={{ maxWidth: "600px", margin: "0 auto", padding: "20px", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <h1 style={{ margin: 0 }}>Mental Health AI</h1>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          {user ? (
            <>
              <select 
                value={character} 
                onChange={(e) => setCharacter(e.target.value)}
                style={{ padding: "8px", borderRadius: "4px" }}
              >
                <option value="Calm Friend">Calm Friend</option>
                <option value="Wise Coach">Wise Coach</option>
                <option value="Habit Builder">Habit Builder</option>
                <option value="Night Support">Night Support</option>
              </select>
              <button onClick={handleLogout} style={{ padding: "8px 12px", borderRadius: "4px", background: "#f44336", color: "#white", border: "none", cursor: "pointer" }}>Logout</button>
            </>
          ) : (
            <button onClick={handleLogin} style={{ padding: "8px 16px", borderRadius: "4px", background: "#4285F4", color: "white", border: "none", cursor: "pointer" }}>Login with Google</button>
          )}
        </div>
      </div>
      <div style={{ height: "400px", overflowY: "auto", border: "1px solid #ccc", padding: "10px", marginBottom: "10px" }}>
        {messages.map((m, i) => (
          <div key={i} style={{ textAlign: m.role === "user" ? "right" : "left", margin: "10px 0" }}>
            <span style={{ background: m.role === "user" ? "#007AFF" : "#E5E5EA", color: m.role === "user" ? "#fff" : "#000", padding: "8px 12px", borderRadius: "16px", display: "inline-block" }}>
              {m.content}
            </span>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: "10px" }}>
        <input 
          value={input} 
          onChange={e => setInput(e.target.value)} 
          onKeyDown={e => e.key === "Enter" && sendMessage()}
          style={{ flex: 1, padding: "10px", borderRadius: "4px", border: "1px solid #ccc" }} 
          placeholder={user ? "Type your message..." : "Please login to chat"} 
          disabled={!user}
        />
        <button onClick={sendMessage} style={{ padding: "10px 20px" }} disabled={!user}>Send</button>
      </div>
      <p className="text-xs text-gray-500 mt-3 text-center">
        This app is for support, not medical diagnosis. If you are in immediate danger, contact local emergency services or a crisis hotline.
      </p>

      {user && (
        <div style={{ marginTop: "40px", padding: "20px", background: "#f9f9f9", borderRadius: "12px", border: "1px solid #eee" }}>
          <h3>How are you feeling?</h3>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "15px" }}>
            {["Happy", "Calm", "Neutral", "Sad", "Anxious", "Angry", "Tired"].map((m) => (
              <button 
                key={m} 
                onClick={() => setMood(m)}
                style={{ 
                  padding: "8px 12px", 
                  borderRadius: "20px", 
                  border: "1px solid #ccc",
                  background: mood === m ? "#007AFF" : "white",
                  color: mood === m ? "white" : "black",
                  cursor: "pointer"
                }}
              >
                {m}
              </button>
            ))}
          </div>
          {mood && (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <textarea 
                placeholder="What happened today? (Optional)"
                value={moodNote}
                onChange={(e) => setMoodNote(e.target.value)}
                style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ccc", minHeight: "60px" }}
              />
              <button 
                onClick={saveMood} 
                disabled={savingMood}
                style={{ padding: "10px", borderRadius: "8px", background: "#34C759", color: "white", border: "none", cursor: "pointer" }}
              >
                {savingMood ? "Saving..." : "Save Daily Mood"}
              </button>
            </div>
          )}

          {moodHistory.length > 0 && (
            <div style={{ marginTop: "20px" }}>
              <h4>Recent Moods</h4>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {moodHistory.map((h, i) => (
                  <div key={i} style={{ fontSize: "0.9rem", padding: "8px", background: "white", borderRadius: "6px", border: "1px solid #eee" }}>
                    <strong>{h.mood}</strong> — {new Date(h.created_at).toLocaleDateString()}
                    {h.note && <div style={{ color: "#666", fontSize: "0.8rem", marginTop: "4px" }}>{h.note}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
