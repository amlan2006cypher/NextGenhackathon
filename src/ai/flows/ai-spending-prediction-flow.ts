
'use server';
/**
 * @fileOverview AI Spending Prediction Flow
 * Analyzes historical monthly spending per category to forecast next month's total and category-wise spending.
 *
 * - predictNextMonthSpending - A function that handles the spending prediction process.
 * - SpendingPredictionInput - The input type for the prediction function.
 * - SpendingPredictionOutput - The return type for the prediction function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { gemini15Flash } from '@genkit-ai/google-genai';

const CategoryHistorySchema = z.object({
  category: z.string().describe('The name of the spending category.'),
  monthlyTotals: z.array(z.number()).describe('Array of total amounts spent in this category for each of the last 3-6 months.'),
});

const SpendingPredictionInputSchema = z.object({
  history: z.array(CategoryHistorySchema).describe('Historical spending data grouped by category.'),
  currentMonthTotal: z.number().describe('Total spent in the current month so far.'),
});
export type SpendingPredictionInput = z.infer<typeof SpendingPredictionInputSchema>;

const SpendingPredictionOutputSchema = z.object({
  month: z.string().describe('The name of the prediction month (e.g., "Next Month").'),
  category_predictions: z.record(z.number()).describe('An object mapping category names to their predicted spending amounts.'),
  total_predicted_spending: z.number().describe('The sum of all category predictions.'),
  confidence_insight: z.string().describe('A brief AI insight about the spending trend or confidence level.'),
});
export type SpendingPredictionOutput = z.infer<typeof SpendingPredictionOutputSchema>;

const predictionPrompt = ai.definePrompt({
  name: 'spendingPredictionPrompt',
  model: gemini15Flash,
  input: { schema: SpendingPredictionInputSchema },
  output: { schema: SpendingPredictionOutputSchema },
  prompt: `You are BeKanjoos AI, a professional financial forecaster. 
Analyze the following historical spending data to predict the spending for next month.

### Task:
1. For each category, identify spending trends.
2. If spending is consistently rising (e.g., [100, 150, 200]), predict a slightly higher amount for next month.
3. If spending is falling, predict a lower amount.
4. If data is limited (e.g., only 1 month), use the average but stay conservative.
5. Calculate the total predicted spending for next month as the sum of all predicted categories.
6. Provide a "confidence_insight" that summarizes a major trend (e.g., "Dining out is trending up 10%").

### Historical Spending Data:
{{#each history}}
- Category: {{{category}}}, Past Months: [{{#each monthlyTotals}}₹{{{this}}}{{#unless @last}}, {{/unless}}{{/each}}]
{{/each}}

### Current Month (Partial) Total: ₹{{{currentMonthTotal}}}

Your output MUST be a JSON object matching the requested schema.`,
});

const aiSpendingPredictionFlow = ai.defineFlow(
  {
    name: 'aiSpendingPredictionFlow',
    inputSchema: SpendingPredictionInputSchema,
    outputSchema: SpendingPredictionOutputSchema,
  },
  async (input) => {
    try {
      const { output } = await predictionPrompt(input);
      return output!;
    } catch (error: any) {
      console.error("AI Spending Prediction Error:", error);
      // Fallback: Simple Average Calculation if AI is busy
      const predictions: Record<string, number> = {};
      let total = 0;
      input.history.forEach(h => {
        const avg = h.monthlyTotals.reduce((a, b) => a + b, 0) / (h.monthlyTotals.length || 1);
        predictions[h.category] = Math.round(avg);
        total += predictions[h.category];
      });
      return {
        month: "Next Month",
        category_predictions: predictions,
        total_predicted_spending: total,
        confidence_insight: "Gemini is currently occupied. A historical average has been used for this projection."
      };
    }
  }
);

export async function predictNextMonthSpending(input: SpendingPredictionInput): Promise<SpendingPredictionOutput> {
  return aiSpendingPredictionFlow(input);
}
