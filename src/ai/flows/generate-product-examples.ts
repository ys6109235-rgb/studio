'use server';
/**
 * @fileOverview A GenAI agent that generates relevant product examples with concise descriptions for a given inventory category.
 *
 * - generateProductExamples - A function that handles the product example generation process.
 * - GenerateProductExamplesInput - The input type for the generateProductExamples function.
 * - GenerateProductExamplesOutput - The return type for the generateProductExamples function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateProductExamplesInputSchema = z.object({
  categoryName: z.string().describe('The name of the inventory category for which to generate product examples, in Arabic.'),
});
export type GenerateProductExamplesInput = z.infer<typeof GenerateProductExamplesInputSchema>;

const GenerateProductExamplesOutputSchema = z.object({
  productExamples: z.array(
    z.object({
      name: z.string().describe('The name of the product example, in Arabic.'),
      description: z.string().describe('A concise description or use of the product example, in Arabic.'),
    })
  ).describe('An array of product examples with their names and descriptions.'),
});
export type GenerateProductExamplesOutput = z.infer<typeof GenerateProductExamplesOutputSchema>;

export async function generateProductExamples(input: GenerateProductExamplesInput): Promise<GenerateProductExamplesOutput> {
  return generateProductExamplesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateProductExamplesPrompt',
  input: {schema: GenerateProductExamplesInputSchema},
  output: {schema: GenerateProductExamplesOutputSchema},
  prompt: `أنت مساعد ذكاء اصطناعي متخصص في إدارة المخزون لشركة مقاولات.

مهمتك هي توليد 3-5 أمثلة لمنتجات ذات صلة لفئة المخزون المحددة، مع وصف موجز لكل منتج يوضح استخدامه أو خصائصه.
يجب أن تكون جميع الأمثلة والأوصاف باللغة العربية.

فئة المخزون: {{{categoryName}}}

أمثلة على المنتج:`,
});

const generateProductExamplesFlow = ai.defineFlow(
  {
    name: 'generateProductExamplesFlow',
    inputSchema: GenerateProductExamplesInputSchema,
    outputSchema: GenerateProductExamplesOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
