import React, { useState } from "react";
import PersonalLoanAgreementUpload from "./PersonalLoanAgreementUpload";
import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import { GoogleGenAI } from "@google/genai";

const backendUrl = import.meta.env.VITE_BACKEND_URL || "http://127.0.0.1:5000";

const PersonalLoanAgreement: React.FC = () => {
  const [geminiResponse, setGeminiResponse] = useState<string>("");
  const [conversation, setConversation] = useState<
    { question: string; answer: string }[]
  >([]);
  const [userQuery, setUserQuery] = useState("");
  const [loadingQuery, setLoadingQuery] = useState(false);

  const cleanText = (text: string): string => {
    if (!text) return "";
    let cleaned = text.replace(/[*_#>`-]/g, "");
    cleaned = cleaned.replace(/\n+/g, " ");
    cleaned = cleaned.replace(/\s+/g, " ").trim();
    cleaned = cleaned.replace(/\.\s*$/g, "।");
    cleaned = cleaned.replace(/\.\s+/g, "। ");
    return cleaned;
  };

  const speakText = async (text: string) => {
    if (!text) return;
    const sentences = text
      .split(/[।.!?]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    const ttsUrl = `${backendUrl}/tts`;
    for (const chunk of sentences) {
      const res = await fetch(ttsUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: chunk }),
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      await new Promise<void>((resolve) => {
        audio.onended = () => {
          URL.revokeObjectURL(url);
          resolve();
        };
        audio.play();
      });
    }
  };

  const handleFollowUp = async () => {
    if (!userQuery.trim()) return;
    const question = userQuery.trim();
    setLoadingQuery(true);
    setUserQuery("");

    try {
      const ai = new GoogleGenAI({
        apiKey: import.meta.env.VITE_GEMINI_API_KEY || "",
      });

      const result = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: question }] }],
        config: {
          systemInstruction: [
            {
              text: `You are a friendly AI financial-legal assistant.
Answer **personal loan agreement** related questions in simple language.
Always include a disclaimer that you are **not** a licensed lawyer/financial advisor and this is only informational.
Respond strictly in pure Chhattisgarhi language (Devanagari script).`,
            },
          ],
        },
      });

      const rawAnswer = result.text ?? "कोनो जवाब नइ मिलिस।";
      const cleanedAnswer = cleanText(rawAnswer);
      setConversation((prev) => [...prev, { question, answer: rawAnswer }]);
      await speakText(cleanedAnswer);
    } catch (err) {
      const fallback = "कृपया दोबारा प्रयास करें।";
      setConversation((prev) => [...prev, { question, answer: fallback }]);
      await speakText(fallback);
    } finally {
      setLoadingQuery(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center bg-gradient-to-b from-green-50 to-emerald-100 p-6">
      <h1 className="text-3xl font-bold text-emerald-800 mb-8">
        पर्सनल लोन एग्रीमेंट अपलोड करें
      </h1>

      <PersonalLoanAgreementUpload onResponse={setGeminiResponse} />

      {geminiResponse && (
        <div className="mt-8 w-full max-w-2xl p-6 bg-white rounded shadow-lg whitespace-pre-wrap">
          <h2 className="text-2xl font-semibold mb-4 text-gray-800">
            हमारे कानूनी/वित्तीय सलाहकार की राय:
          </h2>
          <ReactMarkdown rehypePlugins={[rehypeRaw]}>
            {geminiResponse}
          </ReactMarkdown>
        </div>
      )}

      {geminiResponse && (
        <div className="mt-10 w-full max-w-2xl bg-white p-6 rounded-2xl shadow-lg">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">
            अब आप किसी भी पर्सनल लोन संबंधी प्रश्न पूछ सकते हैं:
          </h3>

          <div className="space-y-6">
            {conversation.map((c, i) => (
              <div key={i} className="bg-emerald-50 rounded p-4">
                <p className="font-semibold text-gray-700">आप: {c.question}</p>
                <ReactMarkdown>{c.answer}</ReactMarkdown>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              placeholder="अपना लोन सम्बन्धी प्रश्न यहाँ लिखें…"
              value={userQuery}
              onChange={(e) => setUserQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleFollowUp();
              }}
              className="flex-1 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400"
            />
            <button
              onClick={handleFollowUp}
              disabled={loadingQuery}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium px-6 py-2 rounded-lg disabled:opacity-50"
            >
              {loadingQuery ? "भेजा जा रहा है…" : "पूछें"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PersonalLoanAgreement;
