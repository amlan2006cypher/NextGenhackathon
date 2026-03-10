
'use server';
/**
 * @fileOverview AI Wishlist Affordability Predictor Flow
 * Analyzes income, current savings, and wishlist items to provide a financial strategy.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { gemini15Flash } from '@genkit-ai/google-genai';

const WishlistItemInputSchema = z.object({
  id: z.string(),
  productName: z.string(),
  price: z.number(),
  priority: z.string(),
});

const AiWishlistAffordabilityInputSchema = z.object({
  currentSavings: z.number().describe('The user\'s total available savings (net balance).'),
  monthlyIncome: z.number().describe('The user\'s current monthly income.'),
  monthlyExpenses: z.number().describe('The user\'s current monthly average expenses.'),
  wishlistItems: z.array(WishlistItemInputSchema).describe('The list of items the user wants to buy.'),
});
export type AiWishlistAffordabilityInput = z.infer<typeof AiWishlistAffordabilityInputSchema>;

const AiWishlistAffordabilityOutputSchema = z.object({
  affordable_now: z.array(z.string()).describe('List of product names the user can buy now.'),
  not_affordable: z.array(z.string()).describe('List of product names requiring more savings.'),
  purchase_order: z.array(z.string()).describe('Recommended order of purchase based on priority and price.'),
  savings_needed: z.number().describe('The total additional savings needed to fulfill the entire wishlist.'),
  financial_advice: z.string().describe('General financial coaching advice based on the analysis.'),
  error: z.string().optional(),
});
export type AiWishlistAffordabilityOutput = z.infer<typeof AiWishlistAffordabilityOutputSchema>;

const affordabilityPrompt = ai.definePrompt({
  name: 'wishlistAffordabilityPrompt',
  model: gemini15Flash,
  input: { schema: AiWishlistAffordabilityInputSchema },
  output: { schema: AiWishlistAffordabilityOutputSchema },
  prompt: `You are BeKanjoos AI, a professional financial strategist.
Your task is to analyze a user's wishlist and determine which items are affordable now based on their savings and income.

User Profile:
- Current Savings: ₹{{{currentSavings}}}
- Monthly Income: ₹{{{monthlyIncome}}}
- Monthly Expenses: ₹{{{monthlyExpenses}}}

Wishlist Items:
{{#each wishlistItems}}
- {{{productName}}}: ₹{{{price}}} (Priority: {{{priority}}})
{{/each}}

Analysis Rules:
1. "Affordable Now" should include items whose total cost is less than 50% of current savings, ensuring an emergency buffer remains.
2. "Purchase Order" should prioritize high-priority items, then lower-priced items to build momentum.
3. Calculate "Savings Needed" as the total cost of all non-affordable items.
4. "Financial Advice" should be playful, encouraging, and specific to their income/expense ratio.

Return the result as a JSON object matching the requested schema.`,
});

const aiWishlistAffordabilityFlow = ai.defineFlow(
  {
    name: 'aiWishlistAffordabilityFlow',
    inputSchema: AiWishlistAffordabilityInputSchema,
    outputSchema: AiWishlistAffordabilityOutputSchema,
  },
  async (input) => {
    try {
      const { output } = await affordabilityPrompt(input);
      return output!;
    } catch (error: any) {
      console.error("AI Affordability Error:", error);
      return {
        affordable_now: [],
        not_affordable: [],
        purchase_order: [],
        savings_needed: 0,
        financial_advice: "Gemini is currently busy reviewing your ledger. Please try again in a few seconds.",
        error: error.message
      };
    }
  }
);

export async function analyzeWishlistAffordability(input: AiWishlistAffordabilityInput): Promise<AiWishlistAffordabilityOutput> {
  return aiWishlistAffordabilityFlow(input);
}
