
'use server';
/**
 * @fileOverview This file implements a Genkit flow for lifestyle-based financial insights.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { gemini15Flash } from '@genkit-ai/google-genai';

const LifestyleInsightInputSchema = z.object({
  transactions: z.array(z.object({
    category: z.string(),
    amount: z.number(),
    date: z.string(),
    description: z.string(),
  })).describe('A list of recent transactions.'),
});
export type LifestyleInsightInput = z.infer<typeof LifestyleInsightInputSchema>;

const LifestyleInsightSchema = z.object({
  insightText: z.string().describe('The punchy insight text.'),
  category: z.string().describe('The primary category.'),
  impactType: z.enum(['savings', 'lifestyle', 'stat']),
  actionableTip: z.string().describe('Short tip.'),
});

const LifestyleInsightOutputSchema = z.object({
  insights: z.array(LifestyleInsightSchema).describe('A list of lifestyle comparisons.'),
  error: z.string().optional(),
});
export type LifestyleInsightOutput = z.infer<typeof LifestyleInsightOutputSchema>;

const lifestylePrompt = ai.definePrompt({
  name: 'lifestyleInsightsPrompt',
  model: gemini15Flash,
  input: { schema: LifestyleInsightInputSchema },
  output: { schema: LifestyleInsightOutputSchema },
  prompt: `You are a lifestyle financial coach. Make financial data relatable using lifestyle benchmarks (₹15k weekend trip, ₹70k phone, ₹8k dinner).

Current Transactions:
{{#each transactions}}
- {{{category}}}: ₹{{{amount}}} ({{{description}}})
{{/each}}

Calculate opportunity costs and provide 3-4 powerful lifestyle insights.`,
});

const aiLifestyleInsightsFlow = ai.defineFlow(
  {
    name: 'aiLifestyleInsightsFlow',
    inputSchema: LifestyleInsightInputSchema,
    outputSchema: LifestyleInsightOutputSchema,
  },
  async (input) => {
    try {
      const { output } = await lifestylePrompt(input);
      return output!;
    } catch (error: any) {
      const isQuotaError = error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED');
      return {
        insights: [],
        error: isQuotaError 
          ? "AI Rate Limit: Too many insights requested at once. Gemini needs a moment to catch its breath." 
          : "Failed to generate lifestyle insights."
      };
    }
  }
);

export async function aiLifestyleInsights(input: LifestyleInsightInput): Promise<LifestyleInsightOutput> {
  return aiLifestyleInsightsFlow(input);
}
