
'use server';
/**
 * @fileOverview This file implements a Genkit flow for identifying spending patterns and overspending.
 *
 * - aiIdentifySpendingPatterns - A function that analyzes categorized transactions to detect spending patterns.
 * - IdentifySpendingPatternsInput - The input type for the aiIdentifySpendingPatterns function.
 * - IdentifySpendingPatternsOutput - The return type for the aiIdentifySpendingPatterns function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const IdentifySpendingPatternsInputSchema = z.object({
  transactions: z.array(z.object({
    id: z.string().optional().describe('Unique identifier for the transaction.'),
    category: z.string().describe('The category of the transaction (e.g., Groceries, Entertainment, Utilities).'),
    amount: z.number().describe('The amount of the transaction.'),
    date: z.string().describe('The date of the transaction in YYYY-MM-DD format.'),
  })).describe('A list of categorized transactions for the current period.'),
  previousSpendingSummary: z.array(z.object({
    category: z.string().describe('The category name.'),
    amount: z.number().describe('The total spending in this category for the previous month/period.'),
  })).optional().describe('A summary of spending in categories from the previous period for historical comparison.'),
});
export type IdentifySpendingPatternsInput = z.infer<typeof IdentifySpendingPatternsInputSchema>;

const SpendingPatternInsightSchema = z.object({
  category: z.string().optional().describe('The category associated with the spending pattern.'),
  patternDescription: z.string().describe('Describe the behavior (e.g., "Dining out spend has doubled since last month").'),
  isWarning: z.boolean().describe('Whether this is a negative overspending warning or just an observation.'),
  recommendation: z.string().describe('Actionable suggestion to improve financial health.'),
});

const IdentifySpendingPatternsOutputSchema = z.object({
  insights: z.array(SpendingPatternInsightSchema).describe('A list of detected spending patterns and overspending warnings.'),
  error: z.string().optional().describe('An error message if pattern detection failed.'),
});
export type IdentifySpendingPatternsOutput = z.infer<typeof IdentifySpendingPatternsOutputSchema>;

export async function aiIdentifySpendingPatterns(
  input: IdentifySpendingPatternsInput
): Promise<IdentifySpendingPatternsOutput> {
  return identifySpendingPatternsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'identifySpendingPatternsPrompt',
  input: { schema: IdentifySpendingPatternsInputSchema },
  output: { schema: IdentifySpendingPatternsOutputSchema },
  prompt: `You are SpendSmart AI, a proactive financial coach. Your goal is to analyze current spending and compare it to previous month data to detect "overspending warnings". All amounts are in Indian Rupees (₹).

Current Transactions:
{{#each transactions}}
- Category: {{{category}}}, Amount: ₹{{{amount}}}, Date: {{{date}}}
{{/each}}

{{#if previousSpendingSummary}}
Historical Data (Previous Month):
{{#each previousSpendingSummary}}
- Category: {{{category}}}, Total Spent: ₹{{{amount}}}
{{/each}}
{{/if}}

Your Task:
1. Identify if the user is spending significantly more in a specific category compared to the previous month.
2. If spending has increased by more than 20%, flag it as a warning (isWarning: true).
3. Provide a helpful, slightly firm "warning" message if they are overspending.
4. If spending is stable or lower, provide a positive reinforcement insight.

Focus on being proactive. Use the "previousSpendingSummary" as the primary training baseline for what 'normal' looks like for this user.`,
});

const identifySpendingPatternsFlow = ai.defineFlow(
  {
    name: 'identifySpendingPatternsFlow',
    inputSchema: IdentifySpendingPatternsInputSchema,
    outputSchema: IdentifySpendingPatternsOutputSchema,
  },
  async (input) => {
    try {
      const { output } = await prompt(input);
      return output!;
    } catch (error: any) {
      const isQuotaError = error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED');
      return {
        insights: [],
        error: isQuotaError 
          ? "AI service is currently at capacity. Spending patterns will refresh soon." 
          : (error.message || "Failed to identify spending patterns")
      };
    }
  }
);
