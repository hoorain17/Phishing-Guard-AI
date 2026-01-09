
import { AnalysisResult } from "../types";

export const analyzeEmail = async (rawEmail: string): Promise<AnalysisResult> => {
  const apiKey = import.meta.env.VITE_API_KEY;

  if (!apiKey) {
    throw new Error("API key is not configured. Please set VITE_API_KEY in your .env file with your OpenAI API key.");
  }

  // Validate OpenAI API key format (should start with "sk-")
  // Reject Gemini keys (start with "AIza")
  if (apiKey.startsWith("AIza") || apiKey.startsWith("AIzaSy")) {
    throw new Error("Detected Gemini API key (starts with 'AIza'). Please remove GEMINI_API_KEY or any Gemini keys from your .env file and set VITE_API_KEY with your OpenAI API key (starts with 'sk-').");
  }
  
  if (!apiKey.startsWith("sk-")) {
    throw new Error("Invalid API key format. OpenAI API keys must start with 'sk-'. Please check your .env file and ensure VITE_API_KEY is set with a valid OpenAI API key.");
  }

  console.log("API Key present:", !!apiKey);
  console.log("API Key length:", apiKey?.length);
  console.log("API Key prefix:", apiKey.substring(0, 7) + "...");

  try {
    const prompt = `Perform a comprehensive cybersecurity forensic analysis on the following raw email content (including headers if available). Identify phishing attempts, social engineering, credential harvesting, or malware delivery indicators.

      Analyze:
      - Sender authenticity and domain spoofing
      - URLs and links for phishing patterns
      - Content for social engineering tactics
      - Psychological manipulation techniques
      - Urgency and pressure tactics
      - Grammatical and spelling anomalies
      - Brand impersonation attempts

      EMAIL CONTENT:
      ---
      ${rawEmail}
      ---

      You MUST respond ONLY with valid JSON in this exact format (no other text):
      {
        "riskScore": <number 0-100>,
        "riskLevel": "<LOW|MEDIUM|HIGH|CRITICAL>",
        "verdict": "<short verdict text>",
        "summary": "<detailed summary>",
        "senderAnalysis": {
          "isSpoofed": <boolean>,
          "authenticityScore": <number 0-100>,
          "details": "<explanation>"
        },
        "contentAnalysis": {
          "urgencyLevel": "<LOW|MEDIUM|HIGH>",
          "psychologicalTriggers": ["<trigger1>", "<trigger2>"],
          "grammaticalIssues": <boolean>
        },
        "urlAnalysis": {
          "suspiciousLinks": ["<url1>", "<url2>"],
          "isMisleading": <boolean>
        },
        "flags": [
          {
            "category": "<category>",
            "severity": "<LOW|MEDIUM|HIGH|CRITICAL>",
            "description": "<description>",
            "evidence": "<evidence>"
          }
        ],
        "recommendations": ["<rec1>", "<rec2>"]
}`;

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "gpt-4o-mini", // Using GPT-4o-mini for cost-effectiveness, can be changed to gpt-4o if needed
        messages: [
          {
            role: "system",
            content: "You are a cybersecurity forensic analyst specializing in email threat detection. Always respond with valid JSON only, no additional text or markdown formatting."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        response_format: { type: "json_object" },
        temperature: 0.3, // Lower temperature for more consistent, analytical responses
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const status = response.status;
      const errorMessage = errorData.error?.message || errorData.message || response.statusText;
      const errorType = errorData.error?.type || errorData.error?.code;

      console.error("OpenAI API Error:", {
        status,
        errorType,
        errorMessage,
        fullError: errorData
      });

      if (status === 400) {
        throw new Error(`Invalid API request: ${errorMessage || "The model or configuration may not be supported."}`);
      } else if (status === 401) {
        throw new Error(`API key is invalid or expired. Please check your OpenAI API key in the .env file. Error: ${errorMessage || "Unauthorized"}`);
      } else if (status === 403) {
        throw new Error(`API key doesn't have permission. Please check your OpenAI API key permissions and billing status. Error: ${errorMessage || "Forbidden"}`);
      } else if (status === 404) {
        throw new Error(`Model not found: ${errorMessage || "Please check your OpenAI API configuration."}`);
      } else if (status === 429) {
        throw new Error(`Rate limit exceeded: ${errorMessage || "Please try again later."}`);
      } else {
        throw new Error(`OpenAI API error (${status}): ${errorMessage || response.statusText}`);
      }
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    
    if (!content) {
      throw new Error("No response content received from OpenAI");
    }

    // Parse the JSON response
    let result: any;
    try {
      result = JSON.parse(content);
    } catch (parseError) {
      throw new Error(`Failed to parse response from OpenAI: ${parseError instanceof Error ? parseError.message : 'Invalid JSON'}`);
    }
    
    // Validate and ensure all required fields are present
    if (!result.riskScore || !result.riskLevel || !result.summary) {
      throw new Error("Invalid response format from OpenAI: missing required fields");
    }

    return result as AnalysisResult;
  } catch (error: any) {
    console.error("Analysis failed:", error);
    console.error("Error details:", error?.message, error?.status, error?.code);

    // Re-throw if it's already a formatted error
    if (error.message && error.message.startsWith("API key") || 
        error.message && error.message.startsWith("Invalid") ||
        error.message && error.message.startsWith("Failed") ||
        error.message && error.message.startsWith("OpenAI") ||
        error.message && error.message.startsWith("Rate limit")) {
      throw error;
    }

    // Handle network errors
    if (error instanceof TypeError && error.message.includes("fetch")) {
      throw new Error("Network error: Failed to connect to OpenAI API. Please check your internet connection.");
    }

      throw new Error(`Failed to analyze email: ${error?.message || 'Unknown error'}`);
  }
};
