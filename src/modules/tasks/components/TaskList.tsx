import { ListPlus } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import type { Task } from '@/services/tasks/types';

import { TaskItem } from './TaskItem';
import type { TaskItemHandlers } from './TaskItem';

interface TaskListProps extends TaskItemHandlers {
  tasks: Task[];
  now: Date;
  emptyTitle: string;
  emptyDescription: string;
  onCreate: () => void;
  showCreateAction?: boolean;
}

/** Список текущих задач с фильтром, который подготовлен на странице модуля. */
export function TaskList({
  tasks,
  now,
  emptyTitle,
  emptyDescription,
  onCreate,
  showCreateAction = true,
  ...handlers
}: TaskListProps) {
  if (tasks.length === 0) {
    return (
      <div className="px-4 py-8">
        <EmptyState
          icon={ListPlus}
          title={emptyTitle}
          description={emptyDescription}
          action={
            showCreateAction ? (
              <Button variant="primary" size="sm" icon={ListPlus} onClick={onCreate}>
                Добавить задачу
              </Button>
            ) : null
          }
        />
      </div>
    );
  }

  return (
    <ul className="app-divide">
      {tasks.map((task) => (
        <TaskItem key={task.id} task={task} now={now} {...handlers} />
      ))}
    </ul>
  );
}
