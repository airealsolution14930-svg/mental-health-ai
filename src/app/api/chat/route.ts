import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function POST(req: Request) {
    const body = await req.json();
    const userMessage = body.message || "";
    const character = body.character || "Empathy Bot";
    const userId = body.userId || null;

    const personalities: Record<string, string> = {
        "Calm Friend": "Be very gentle, warm, and focused on listening. Use soft language and avoid giving too much advice unless asked.",
        "Wise Coach": "Be supportive but direct. Focus on perspective-shifting, growth, and asking deep questions to help the user find their own strength.",
        "Habit Builder": "Focused and practical. Help the user break down their stress into tiny, manageable actions they can do right now.",
        "Night Support": "Calm, grounding, and rhythmic. Perfect for someone who is anxious at night. Focus on slow breathing and safe, quiet thoughts."
    };

    const basePrompt = `
You are a supportive mental health companion.
Your role is to listen, respond with empathy, and offer small helpful steps.
Use simple, calm, human language.
Do not give medical diagnosis.
Do not act like a replacement for a therapist.
If the user expresses self-harm, suicide, or immediate danger, encourage emergency help and crisis support.
`;

    const characterPersonality = personalities[character] || personalities["Calm Friend"];
    const systemPrompt = `${basePrompt}\n\nCURRENT PERSONALITY: ${characterPersonality}`;

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        },
        body: JSON.stringify({
            model: "llama-3.1-8b-instant",
            messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: userMessage },
            ],
            temperature: 0.7,
        }),
    });

    const data = await response.json();
    const reply = data?.choices?.[0]?.message?.content || "I’m here with you. Tell me more.";

    // Save to database with userId
    await supabase.from("messages").insert([
        { role: "user", content: userMessage, character: character, user_id: userId },
        { role: "ai", content: reply, character: character, user_id: userId }
    ]);

    return NextResponse.json({ reply });
}