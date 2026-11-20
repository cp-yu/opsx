import { promises as fs } from 'fs';
import path from 'path';
import { validateTaskStructure } from '../core/parsers/task-structure.js';

export interface TaskProgress {
  total: number;
  completed: number;
}

export function countTasksFromContent(content: string): TaskProgress {
  return validateTaskStructure(content).progress;
}

export async function getTaskProgressForChange(changesDir: string, changeName: string): Promise<TaskProgress> {
  const tasksPath = path.join(changesDir, changeName, 'tasks.md');
  try {
    const content = await fs.readFile(tasksPath, 'utf-8');
    return countTasksFromContent(content);
  } catch {
    return { total: 0, completed: 0 };
  }
}

export function formatTaskStatus(progress: TaskProgress): string {
  if (progress.total === 0) return 'No goals';
  if (progress.completed === progress.total) return '✓ Complete';
  return `${progress.completed}/${progress.total} goals`;
}
