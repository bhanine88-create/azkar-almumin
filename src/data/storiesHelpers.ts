import { IslamicStory, IslamicStoryChapter, IslamicStoryQuiz } from '../types';

export interface StoryInput {
  id: string;
  title: string;
  category: IslamicStory['category'];
  summary?: string;
  epithet?: string;
  eraAndPlace?: string;
  mentionedIn?: string;
  source?: string;
  prophetOrder?: number;
  chapters: IslamicStoryChapter[];
  lessons?: string[];
  quiz?: IslamicStoryQuiz;
}

/**
 * Builds a chaptered story. `content` is the plain text of every chapter (with
 * its ayah), so search, word counts and reading time keep working unchanged.
 */
export function buildStory(input: StoryInput): IslamicStory {
  const content = input.chapters
    .map((chapter) => [chapter.title, chapter.body, chapter.ayahText ? `«${chapter.ayahText}»` : ''].filter(Boolean).join('\n\n'))
    .join('\n\n');
  return { ...input, content };
}
