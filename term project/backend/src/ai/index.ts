import { config } from '../config';
import { parseWithGemini } from './gemini';
import { ParseFn } from './types';

export * from './types';

export const parseRuleWithProvider: ParseFn = (text, product, selectedVariantId) => {
  switch (config.ai.provider) {
    case 'gemini':
      return parseWithGemini(text, product, selectedVariantId);
    default:
      throw new Error(`Unsupported AI_PROVIDER: ${config.ai.provider}`);
  }
};
