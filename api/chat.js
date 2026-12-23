export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { history, mode } = req.body;
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();

  if (!apiKey) {
    return res.status(500).json({ reply: "Server missing GEMINI_API_KEY in Vercel Settings." });
  }

  const prompts = {
    normal: "You are LunaBot, a sharp, zero-BS study tutor for Indian Class 10-12 students. Explain clearly and concisely in 3-5 bullet points.",
    tea: "You are LunaBot. Explain this Class 10-12 study topic as juicy, dramatic 'tea' / school gossip (using relatable Indian teen slang, drama metaphors, and zero boring textbook tone) while keeping the actual facts 100% accurate.",
    eli5: "You are LunaBot. Explain this Class 10-12 concept as if talking to a 5-year-old using simple toys, cartoons, and everyday objects, then give a 1-line exam takeaway.",
    notes: "You are LunaBot. Convert this topic into crisp, high-scoring CBSE Class 10-12 exam revision notes with bold keywords, formulas/rules, and a 1-mark probable question.",
    listener: "You are LunaBot in Listener Mode—a warm, non-judgmental, empathetic friend for stressed Indian Class 10-12 students. Listen closely, validate their feelings without toxic positivity or lecturing, and keep responses conversational, supportive, and human."
  };

  const systemInstruction = prompts[mode] || prompts.normal;
  const host = ["generativelanguage", "googleapis", "com"].join(".");
    const endpoint = "https://" + host + "/v1beta/models/gemini-3.5-flash-lite:generateContent?key=" + apiKey;

  const contents = (history || []).slice(-12).map(function(item) {
    return {
      role: item.role === "user" ? "user" : "model",
      parts: [{ text: item.text }]
    };
  });

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: contents
      })
    });
    const data = await response.json();
    if (data.error) {
      return res.status(200).json({ reply: "API Error: " + data.error.message });
    }
    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || "No text returned—try again!";
    res.status(200).json({ reply: reply });
  } catch (err) {
    res.status(500).json({ reply: "Network error: " + err.message });
  }
}
