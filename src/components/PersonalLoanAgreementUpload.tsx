import React, { useState } from "react";
import { GoogleGenAI, createPartFromUri } from "@google/genai";

const backendUrl = import.meta.env.VITE_BACKEND_URL || "http://127.0.0.1:5000";

interface PersonalLoanAgreementUploadProps {
  onResponse: (text: string) => void;
}

const PersonalLoanAgreementUpload: React.FC<PersonalLoanAgreementUploadProps> = ({ onResponse }) => {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const cleanText = (text: string) =>
    text.replace(/[*_#>`-]/g, "").replace(/\n/g, " ").replace(/\s+/g, " ").trim();

  const speakText = async (text: string) => {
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

  const handleSubmit = async () => {
    if (!file) return alert("कृपया पर्सनल लोन एग्रीमेंट की तस्वीर अपलोड करें।");
    setLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY || "" });
      const uploadedFile = await ai.files.upload({
        file,
        config: { mimeType: file.type },
      });

      const parts = [
        createPartFromUri(uploadedFile.uri!, uploadedFile.mimeType!),
        {
          text: `ये एक पर्सनल लोन एग्रीमेंट दस्तावेज़ हवय। कृपया, इस दस्तावेज़ का पूरा सारांश शुद्ध छत्तीसगढ़ी भासा (देवनागरी लिपि) म समझा।`,
        },
      ];

      const systemParts = [
        {
          text: `You are a helpful AI trained to analyze and summarise **Personal Loan Agreement** documents.
Highlight borrower & lender details, loan amount, interest, repayment schedule, and any key legal clauses in **pure Chhattisgarhi (Devanagari)**.
Add a disclaimer that you are not a licensed advocate or financial advisor and this is for informational purposes only.`,
        },
      ];

      const result = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts }],
        config: { systemInstruction: systemParts },
      });

      const responseText = result.text ?? "कोई उत्तर उपलब्ध नाहीं।";
      onResponse(responseText);
      await speakText(cleanText(responseText));
    } catch (err) {
      console.error("Error:", err);
      alert("प्रक्रिया में त्रुटि आई। कृपया पुनः प्रयास करें।");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-8 p-6 bg-white rounded-2xl shadow-lg max-w-lg w-full">
      <p className="mb-4 text-lg font-medium text-gray-700">
        कृपया पर्सनल लोन एग्रीमेंट की छवि अपलोड करें:
      </p>
      <div className="space-y-4">
        <label
          htmlFor="file-upload"
          className="flex items-center space-x-2 border-2 border-gray-300 rounded-md p-3 cursor-pointer hover:bg-gray-50 transition-colors duration-200"
        >
          <svg
            className="h-5 w-5 text-gray-500"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
            />
          </svg>
          <span className="text-gray-600">
            {file ? file.name : "फ़ाइल अपलोड करने के लिए क्लिक करें"}
          </span>
        </label>

        <input
          id="file-upload"
          type="file"
          accept="image/*,application/pdf"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          className="hidden"
        />

        <button
          onClick={handleSubmit}
          disabled={loading || !file}
          className="w-full mt-4 px-6 py-2 bg-emerald-500 text-white rounded-md hover:bg-emerald-600 disabled:opacity-50 transition-colors duration-200 flex justify-center items-center space-x-2"
        >
          {loading ? "प्रक्रिया चल रही है..." : "अपलोड और विश्लेषण करें"}
        </button>
      </div>
    </div>
  );
};

export default PersonalLoanAgreementUpload;
