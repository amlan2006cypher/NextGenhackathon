
'use server';
/**
 * @fileOverview This file implements an AI flow to generate daily budgeting challenges.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { gemini15Flash } from '@genkit-ai/google-genai';

const DailyChallengeInputSchema = z.object({
  dailyLimit: z.number().describe('The calculated daily spending limit based on the remaining budget.'),
  recentSpent: z.number().describe('Amount spent in the last 24-48 hours.'),
  pastBehaviorSummary: z.string().optional().describe('Brief summary of typical spending habits (e.g., "Frequent dining out", "High weekend spender").'),
});
export type DailyChallengeInput = z.infer<typeof DailyChallengeInputSchema>;

const DailyChallengeOutputSchema = z.object({
  challengeTitle: z.string().describe('A catchy, playful title for the challenge.'),
  challengeDescription: z.string().describe('1-2 sentences explaining the challenge and why it matters.'),
  challengeAmount: z.number().optional().describe('A specific target amount if applicable.'),
  emoji: z.string().describe('A single fun, relevant emoji.'),
  error: z.string().optional(),
});
export type DailyChallengeOutput = z.infer<typeof DailyChallengeOutputSchema>;

const challengePrompt = ai.definePrompt({
  name: 'dailyChallengePrompt',
  model: gemini15Flash,
  input: { schema: DailyChallengeInputSchema },
  output: { schema: DailyChallengeOutputSchema },
  prompt: `You are BeKanjoos AI, a playful and encouraging financial coach. Your goal is to create a small, achievable spending challenge for the user for today.

Context:
- User's Daily Limit: ₹{{{dailyLimit}}}
- Recent Spending: ₹{{{recentSpent}}}
{{#if pastBehaviorSummary}}- Behavior Pattern: {{{pastBehaviorSummary}}}{{/if}}

Rules:
1. Make it actionable and realistic.
2. The tone should be motivating and fun.
3. Never set an impossible goal (e.g., ₹0 if they have a high budget).
4. Use the user's daily limit as a benchmark.

Challenge Examples:
- "Stay 10% below your limit today"
- "Only essential purchases allowed until sunset"
- "The ₹0 Impulse Challenge: Skip the extra coffee"

Your output MUST be a JSON object with: challengeTitle, challengeDescription, challengeAmount (if applicable), and emoji.`,
});

const aiDailyChallengeFlow = ai.defineFlow(
  {
    name: 'aiDailyChallengeFlow',
    inputSchema: DailyChallengeInputSchema,
    outputSchema: DailyChallengeOutputSchema,
  },
  async (input) => {
    try {
      const { output } = await challengePrompt(input);
      return output!;
    } catch (error: any) {
      const isQuotaError = error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED');
      return {
        challengeTitle: "The Discipline Sprint",
        challengeDescription: "Keep it simple today: Try to stay just slightly under your usual spending habits. You got this!",
        emoji: "🎯",
        error: isQuotaError ? "AI Service Busy" : "Failed to generate challenge"
      };
    }
  }
);

export async function getDailyChallenge(input: DailyChallengeInput): Promise<DailyChallengeOutput> {
  return aiDailyChallengeFlow(input);
}
