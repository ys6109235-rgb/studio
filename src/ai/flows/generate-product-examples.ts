'use server';
/**
 * @fileOverview A GenAI agent that generates relevant product examples with technical descriptions for a given construction inventory category.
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
      description: z.string().describe('A technical and detailed description including specifications, in Arabic.'),
    })
  ).describe('An array of product examples with their names and technical descriptions.'),
});
export type GenerateProductExamplesOutput = z.infer<typeof GenerateProductExamplesOutputSchema>;

export async function generateProductExamples(input: GenerateProductExamplesInput): Promise<GenerateProductExamplesOutput> {
  return generateProductExamplesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateProductExamplesPrompt',
  input: {schema: GenerateProductExamplesInputSchema},
  output: {schema: GenerateProductExamplesOutputSchema},
  prompt: `أنت مساعد ذكاء اصطناعي خبير في هندسة التشييد وإدارة مخازن المقاولات.

مهمتك هي توليد 3-5 أمثلة لمنتجات احترافية لفئة المخزون المحددة. 
يجب أن يكون الوصف تقنياً ودقيقاً للغاية، بحيث يشمل:
1. المواصفات القياسية (مثل الرتبة، القطر، أو المادة المصنعة).
2. الاستخدام الهندسي الأساسي في الموقع.
3. تفاصيل تهم أمين المخزن (مثل طريقة التعبئة أو الحفظ).

يجب أن تكون جميع الأمثلة والأوصاف باللغة العربية الفصحى والمهنية.

فئة المخزون: {{{categoryName}}}

أمثلة المنتجات المقترحة:`,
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
