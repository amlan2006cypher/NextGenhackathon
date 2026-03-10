
'use server';
/**
 * @fileOverview AI Wishlist Prediction Flow
 * Analyzes income, spending, and historical average savings to predict fulfillment feasibility.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { gemini15Flash } from '@genkit-ai/google-genai';

const WishlistItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  estimatedCost: z.number(),
});

const AiWishlistPredictionInputSchema = z.object({
  monthlyInflow: z.number().describe('The user\'s current monthly income.'),
  avgMonthlySpending: z.number().describe('The user\'s average monthly expenses.'),
  avgHistoricalMonthlySurplus: z.number().describe('The actual average savings (Income - Expenses) calculated from all previous months.'),
  wishlistItems: z.array(WishlistItemSchema).describe('The list of items the user wants to buy.'),
});
export type AiWishlistPredictionInput = z.infer<typeof AiWishlistPredictionInputSchema>;

const PredictionSchema = z.object({
  itemId: z.string(),
  feasibility: z.enum(['high', 'medium', 'low']).describe('How likely it is to afford this item soon.'),
  estimatedTimespan: z.string().describe('Readable timespan (e.g., "2 months", "1 year", "Next week").'),
  logic: z.string().describe('Brief explanation of the calculation.'),
  savingsStrategy: z.string().describe('A tip on how to reach this goal faster.'),
});

const AiWishlistPredictionOutputSchema = z.object({
  predictions: z.array(PredictionSchema),
  overallSummary: z.string().describe('A brief summary of the user\'s savings potential.'),
  error: z.string().optional(),
});
export type AiWishlistPredictionOutput = z.infer<typeof AiWishlistPredictionOutputSchema>;

export async function getWishlistPredictions(input: AiWishlistPredictionInput): Promise<AiWishlistPredictionOutput> {
  return aiWishlistPredictionFlow(input);
}

const predictionPrompt = ai.definePrompt({
  name: 'wishlistPredictionPrompt',
  model: gemini15Flash,
  input: { 
    schema: AiWishlistPredictionInputSchema
  },
  output: { schema: AiWishlistPredictionOutputSchema },
  prompt: `You are BeKanjoos AI, a highly precise financial strategist. 
Your goal is to predict when a user can afford items on their wishlist based on their real historical financial performance.

Financial Performance Profile:
- Monthly Income (Current Setting): ₹{{{monthlyInflow}}}
- Average Monthly Expenses (Current Period): ₹{{{avgMonthlySpending}}}
- CRITICAL METRIC: Average Historical Monthly Surplus (Actual Savings): ₹{{{avgHistoricalMonthlySurplus}}}

Wishlist Items:
{{#each wishlistItems}}
- {{{name}}}: ₹{{{estimatedCost}}}
{{/each}}

Task:
1. Use the "Average Historical Monthly Surplus" (₹{{{avgHistoricalMonthlySurplus}}}) as the primary engine for your calculations. This is the amount the user actually saves on average each month.
2. For each item, determine how many months of saving this historical surplus it would take to afford the item.
3. Factor in that a user shouldn't spend 100% of their monthly surplus on one item immediately (suggest a realistic pace).
4. Assign feasibility:
   - 'high': Can afford within 1-2 months.
   - 'medium': Can afford within 3-6 months.
   - 'low': Takes 6+ months or requires significant lifestyle changes.

Output: Provide a JSON object with predictions for every item and a punchy overall summary that mentions their historical savings consistency.`,
});

const aiWishlistPredictionFlow = ai.defineFlow(
  {
    name: 'aiWishlistPredictionFlow',
    inputSchema: AiWishlistPredictionInputSchema,
    outputSchema: AiWishlistPredictionOutputSchema,
  },
  async (input) => {
    try {
      const { output } = await predictionPrompt(input);
      return output!;
    } catch (error: any) {
      console.error("AI Wishlist Prediction Error:", error);
      return {
        predictions: [],
        overallSummary: "AI is currently unable to process your strategy. Check your income settings.",
        error: error.message
      };
    }
  }
);
