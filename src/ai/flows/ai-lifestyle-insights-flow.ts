'use server';
/**
 * @fileOverview This file implements a Genkit flow for generating powerful lifestyle-based financial insights.
 * It translates mundane spending habits into relatable lifestyle comparisons.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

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
  insightText: z.string().describe('The punchy insight text (e.g., "Your coffee habit is 2 weekend trips/year").'),
  category: z.string().describe('The primary category this insight relates to.'),
  impactType: z.enum(['savings', 'lifestyle', 'stat']).describe('The type of impact being highlighted.'),
  actionableTip: z.string().describe('A short, actionable tip to reclaim this value.'),
});

const LifestyleInsightOutputSchema = z.object({
  insights: z.array(LifestyleInsightSchema).describe('A list of lifestyle comparisons and insights.'),
  error: z.string().optional(),
});
export type LifestyleInsightOutput = z.infer<typeof LifestyleInsightOutputSchema>;

const lifestylePrompt = ai.definePrompt({
  name: 'lifestyleInsightsPrompt',
  input: { schema: LifestyleInsightInputSchema },
  output: { schema: LifestyleInsightOutputSchema },
  prompt: `You are a lifestyle financial coach. Your job is to make financial data "hurt" or "inspire" by using relatable lifestyle comparisons.
All amounts are in Indian Rupees (₹).

Reference benchmarks for lifestyle costs:
- Weekend trip: ₹15,000
- High-end Smartphone: ₹70,000
- Premium Gym Membership (Yearly): ₹25,000
- 5-Star Dining Experience: ₹8,000

Current Transactions:
{{#each transactions}}
- {{{category}}}: ₹{{{amount}}} ({{{description}}})
{{/each}}

Your Task:
1. Find recurring small expenses (Coffee, Snacks, Cabs, Subscriptions).
2. Calculate their annual weight (Monthly amount * 12).
3. Compare the annual total to one of the lifestyle benchmarks.
4. Create 3-4 unique, powerful insights.

Examples:
- "Your ₹150 daily coffee is actually ₹54,000/year – that's 3 luxury weekend getaways you're sipping away."
- "Reducing food delivery by just 10% adds ₹12,000/year to your 'Freedom Fund'."
- "Your 'invisible' subscriptions total ₹2,400/month. That's a new smartphone every two years."

Make the tone professional but provocative. Focus on the 'Opportunity Cost' of small habits.`,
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
        error: isQuotaError ? "AI is catching its breath. Insights will update soon." : "Failed to generate lifestyle insights."
      };
    }
  }
);

export async function aiLifestyleInsights(input: LifestyleInsightInput): Promise<LifestyleInsightOutput> {
  return aiLifestyleInsightsFlow(input);
}
