import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { classifyTextLocally } from '@/lib/ai-moderation';
import {
  CAMPUS_SESSION_COOKIE,
  isLocalhostRequest,
  verifyCampusSessionToken,
} from '@/lib/campus-otp';

const ModerateBodySchema = z.object({
  text: z.string().max(4000),
});

export async function POST(request: NextRequest) {
  // Only signed-in students reach the chat that calls this, and the Gemini key is paid,
  // so refuse anonymous callers instead of classifying text for anyone on the internet.
  const session = await verifyCampusSessionToken(
    request.cookies.get(CAMPUS_SESSION_COOKIE)?.value,
    isLocalhostRequest(request)
  );
  if (!session) {
    return NextResponse.json(
      { flagged: false, reason: 'unauthenticated', confidence: 0 },
      { status: 401 }
    );
  }

  try {
    const json = await request.json();
    const parsed = ModerateBodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { flagged: false, reason: 'invalid_payload', confidence: 0 },
        { status: 400 }
      );
    }

    const { text } = parsed.data;
    // Tier 1 local check
    const localResult = classifyTextLocally(text);
    if (localResult.flagged) {
      return NextResponse.json(localResult);
    }

    // Tier 2 Gemini safety classification when GEMINI_API_KEY is configured
    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    if (!geminiKey) {
      return NextResponse.json({ flagged: false, reason: 'clean', confidence: 0 });
    }

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
        geminiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `You are a strict university campus chat moderator. Classify whether the following student message contains profanity, slurs, harassment, hate speech, sexual content, or threats. Reply ONLY with compact JSON: {"flagged": boolean, "reason": string, "confidence": number}.\n\nMessage: ${JSON.stringify(
                    text
                  )}`,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0,
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!geminiRes.ok) {
      return NextResponse.json({ flagged: false, reason: 'clean', confidence: 0 });
    }

    const payload = (await geminiRes.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    const parsedAi = JSON.parse(rawText) as {
      flagged?: boolean;
      reason?: string;
      confidence?: number;
    };

    return NextResponse.json({
      flagged: Boolean(parsedAi.flagged),
      reason: parsedAi.reason || 'clean',
      confidence: typeof parsedAi.confidence === 'number' ? parsedAi.confidence : 0.9,
    });
  } catch {
    return NextResponse.json({ flagged: false, reason: 'clean', confidence: 0 });
  }
}
