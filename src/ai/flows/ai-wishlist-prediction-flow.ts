'use server';
/**
 * @fileOverview AI Wishlist Prediction Flow
 * Analyzes income, spending, and wishlist items to predict fulfillment feasibility and timespans.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const WishlistItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  estimatedCost: z.number(),
});

const AiWishlistPredictionInputSchema = z.object({
  monthlyInflow: z.number().describe('The user\'s total monthly income.'),
  avgMonthlySpending: z.number().describe('The user\'s average monthly expenses.'),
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
  input: { 
    schema: AiWishlistPredictionInputSchema.extend({
      monthlySurplus: z.number()
    })
  },
  output: { schema: AiWishlistPredictionOutputSchema },
  prompt: `You are BeKanjoos AI, a highly precise financial strategist. 
Your goal is to predict when a user can afford items on their wishlist based on their financial surplus.

User Profile:
- Monthly Income: ₹{{{monthlyInflow}}}
- Average Monthly Expenses: ₹{{{avgMonthlySpending}}}
- Current Monthly Surplus: ₹{{{monthlySurplus}}}

Wishlist Items:
{{#each wishlistItems}}
- {{{name}}}: ₹{{{estimatedCost}}}
{{/each}}

Task:
1. Calculate the monthly surplus (Income - Expenses) which is already provided as {{{monthlySurplus}}}.
2. For each item, determine how many months of saving the total surplus it would take.
3. Factor in that a user shouldn't spend 100% of their surplus on one item immediately (suggest a realistic pace).
4. Assign feasibility:
   - 'high': Can afford within 1-2 months.
   - 'medium': Can afford within 3-6 months.
   - 'low': Takes 6+ months or requires significant lifestyle changes.

Output: Provide a JSON object with predictions for every item and a punchy overall summary.`,
});

const aiWishlistPredictionFlow = ai.defineFlow(
  {
    name: 'aiWishlistPredictionFlow',
    inputSchema: AiWishlistPredictionInputSchema,
    outputSchema: AiWishlistPredictionOutputSchema,
  },
  async (input) => {
    try {
      const monthlySurplus = input.monthlyInflow - input.avgMonthlySpending;
      
      const { output } = await predictionPrompt({
        ...input,
        monthlySurplus
      });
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
