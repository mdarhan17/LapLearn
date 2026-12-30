// Optional AI helper. Works with any OpenAI-style /chat/completions service.
import { env, aiEnabled } from '../config/env.js';
import { AiUsage } from '../models/index.js';
import HttpError from './HttpError.js';
import { dayText } from './helpers.js';

// Counts one question. Stops when the daily limit is reached.
export async function useDailyLimit(user) {
  if (!aiEnabled()) throw new HttpError(404, 'The AI helper is not switched on.');
  const usage = await AiUsage.findOneAndUpdate({ user: user._id, day: dayText() }, { $inc: { count: 1 } }, { upsert: true, returnDocument: 'after' });
  if (user.role === 'student' && usage.count > env.ai.dailyLimit) {
    throw new HttpError(429, `You have used all ${env.ai.dailyLimit} AI questions for today. Please come back tomorrow.`);
  }
  return Math.max(0, env.ai.dailyLimit - usage.count);
}

// Asks the AI and returns the JSON object from its reply.
export async function askAi(systemText, userText) {
  let response;
  try {
    response = await fetch(`${env.ai.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.ai.key}` },
      body: JSON.stringify({
        model: env.ai.model,
        messages: [
          { role: 'system', content: systemText + ' Reply with one JSON object only. No other text.' },
          { role: 'user', content: userText },
        ],
      }),
      signal: AbortSignal.timeout(60000),
    });
  } catch {
    throw new HttpError(502, 'The AI service did not answer. Please try again.');
  }
  if (!response.ok) {
    console.error('AI service error', response.status, (await response.text()).slice(0, 300));
    throw new HttpError(502, 'The AI service gave an error. Please try again later.');
  }
  try {
    const text = (await response.json()).choices[0].message.content;
    return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
  } catch {
    throw new HttpError(502, 'The AI answer could not be read. Please try again.');
  }
}

// Picks the lessons that share the most words with the question.
export function findBestLessons(lessons, question, limit = 4) {
  const words = [...new Set(question.toLowerCase().match(/[a-z0-9+#]{3,}/g) || [])];
  return lessons
    .map((lesson) => {
      const title = lesson.title.toLowerCase();
      const text = lesson.content.toLowerCase();
      const score = words.reduce((sum, word) => sum + (title.includes(word) ? 3 : 0) + (text.includes(word) ? 1 : 0), 0);
      return { lesson, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => item.lesson);
}
