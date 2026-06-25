import { QuestionType } from '@wedding-quiz/shared';

export const defaultChoiceOptionTexts = (): string[] => ['', ''];

export function choiceOptionsFromQuestion(options: { text: string }[]): string[] {
  if (options.length >= 2) {
    return options.map((option) => option.text);
  }
  return defaultChoiceOptionTexts();
}

export function buildQuestionOptionsPayload(
  type: QuestionType,
  optionTexts: string[],
): { text: string }[] | undefined {
  if (type !== QuestionType.CHOICE) return undefined;
  return optionTexts.map((text) => text.trim()).filter(Boolean).map((text) => ({ text }));
}

export function validateChoiceOptions(type: QuestionType, optionTexts: string[]): string | null {
  if (type !== QuestionType.CHOICE) return null;
  const filled = optionTexts.map((text) => text.trim()).filter(Boolean);
  if (filled.length < 2) {
    return 'Добавьте минимум 2 варианта ответа';
  }
  return null;
}

export const questionTypeLabel: Record<QuestionType, string> = {
  [QuestionType.TEXT]: 'Свободный ответ',
  [QuestionType.CHOICE]: 'Выбор варианта',
};
