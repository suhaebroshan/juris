import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.API_KEY;

if (!apiKey) {
  console.error("API_KEY is not defined in the environment variables.");
}

const ai = new GoogleGenAI({ apiKey: apiKey || '' });

export const streamLegalResponse = async (
  prompt: string,
  systemInstruction: string,
  files: { data: string; type: string }[] | null,
  onChunk: (text: string) => void
): Promise<void> => {
  try {
    const parts: any[] = [];
    
    // If there are files/images, add them to the request
    if (files && files.length > 0) {
        files.forEach(file => {
            const cleanBase64 = file.data.split(',')[1] || file.data;
            parts.push({
                inlineData: {
                    mimeType: file.type,
                    data: cleanBase64
                }
            });
        });
    }
    
    parts.push({ text: prompt });

    // Using gemini-3-pro-preview for maximum reasoning capability
    const result = await ai.models.generateContentStream({
      model: 'gemini-3-pro-preview',
      contents: { parts },
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.1, // Very low temperature for maximum consistency and adherence to law
        topK: 40,
        topP: 0.90,
        maxOutputTokens: 8192,
      }
    });

    for await (const chunk of result) {
      const text = chunk.text;
      if (text) {
        onChunk(text);
      }
    }
  } catch (error) {
    console.error("Gemini API Error:", error);
    onChunk("\n\n> **SYSTEM ALERT**: Connection to Legal Corpus interrupted. Please verify credentials and network status.");
  }
};