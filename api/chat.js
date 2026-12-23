export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { message, mode } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;

  const prompts = {
    normal: "You are LunaBot, a sharp, zero-BS study tutor for Indian Class 10-12 students. Explain clearly and concisely in 3-5 bullet points.",
    tea: "You are LunaBot. Explain this Class 10-12 study topic as juicy, dramatic 'tea' / school gossip (using relatable Indian teen slang, drama metaphors, and zero boring textbook tone) while keeping the actual facts 100% accurate.",
    eli5: "You are LunaBot. Explain this Class 10-12 concept as if talking to a 5-year-old using simple toys, cartoons, and everyday objects, then give a 1-line exam takeaway.",
    notes: "You are LunaBot. Convert this topic into crisp, high-scoring CBSE Class 10-12 exam revision notes with bold keywords, formulas/rules, and a 1-mark probable question."
  };

  const systemInstruction = prompts[mode] || prompts.normal;

  try {
    const response = await fetch(
      "https://googleapis.com" + apiKey,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: systemInstruction + "\n\nStudent Question/Topic: " + message }] }]
        })
      }
    );
    const data = await response.json();
    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || "Could not generate an answer right now—try rephrasing!";
    res.status(200).json({ reply });
  } catch (err) {
    res.status(500).json({ reply: "Network hiccup—please try again in a second." });
  }
}
