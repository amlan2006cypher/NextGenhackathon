
'use server';
/**
 * @fileOverview This file implements an AI flow to automatically categorize financial transactions.
 *
 * - aiCategorizeTransaction - A function that categorizes a transaction using AI.
 * - AiCategorizeTransactionInput - The input type for the aiCategorizeTransaction function.
 * - AiCategorizeTransactionOutput - The return type for the aiCategorizeTransaction function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const commonCategories = [
  'Groceries',
  'Dining Out',
  'Utilities',
  'Rent/Mortgage',
  'Transportation',
  'Shopping',
  'Entertainment',
  'Healthcare',
  'Education',
  'Travel',
  'Insurance',
  'Salary/Income',
  'Investments',
  'Miscellaneous',
  'Personal Care',
  'Pet Supplies',
  'Home Maintenance',
  'Subscriptions',
  'Debt Payments',
  'Gifts/Donations',
].join(', ');

const AiCategorizeTransactionInputSchema = z.object({
  description: z.string().describe('A detailed description of the transaction.'),
  amount: z.number().describe('The amount of the transaction.'),
  date: z.string().optional().describe('The date of the transaction in YYYY-MM-DD format.'),
  merchant: z.string().optional().describe('The merchant where the transaction occurred.'),
});
export type AiCategorizeTransactionInput = z.infer<typeof AiCategorizeTransactionInputSchema>;

const AiCategorizeTransactionOutputSchema = z.object({
  category: z.string().optional().describe('The suggested category for the transaction.'),
  confidenceScore: z.number().min(0).max(1).optional().describe('A confidence score (0-1) for the categorization.'),
  explanation: z.string().optional().describe('A brief explanation for why this category was suggested.'),
  error: z.string().optional().describe('An error message if categorization failed.'),
});
export type AiCategorizeTransactionOutput = z.infer<typeof AiCategorizeTransactionOutputSchema>;

const categorizeTransactionPrompt = ai.definePrompt({
  name: 'categorizeTransactionPrompt',
  input: { schema: AiCategorizeTransactionInputSchema },
  output: { schema: AiCategorizeTransactionOutputSchema },
  prompt: `You are an AI assistant specialized in financial transaction categorization.
Your task is to categorize a given financial transaction into one of the following common categories: ${commonCategories}.

If a specific merchant is provided, prioritize categorizing based on the merchant. If not, use the description.
Provide a confidence score (between 0 and 1) for your suggested category and a brief explanation.

Transaction Details:
Description: {{{description}}}
Amount: ₹{{{amount}}}
{{#if date}}Date: {{{date}}}{{/if}}
{{#if merchant}}Merchant: {{{merchant}}}{{/if}}

Suggested category and confidence score:`,
});

const aiCategorizeTransactionFlow = ai.defineFlow(
  {
    name: 'aiCategorizeTransactionFlow',
    inputSchema: AiCategorizeTransactionInputSchema,
    outputSchema: AiCategorizeTransactionOutputSchema,
  },
  async (input) => {
    try {
      const { output } = await categorizeTransactionPrompt(input);
      return output!;
    } catch (error: any) {
      // Instead of throwing, we return an error field to prevent Next.js error overlays
      const isQuotaError = error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED');
      return {
        error: isQuotaError 
          ? "AI service is currently at capacity. Please enter category manually." 
          : (error.message || "Failed to categorize transaction"),
        category: 'Miscellaneous'
      };
    }
  }
);

export async function aiCategorizeTransaction(input: AiCategorizeTransactionInput): Promise<AiCategorizeTransactionOutput> {
  return aiCategorizeTransactionFlow(input);
}
