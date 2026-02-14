// ============================================================
// UseCase: GetTodoById（Todo を1件取得する）
// ============================================================

import { TodoRepository } from '../domain/repository/TodoRepository';

export interface GetTodoOutput {
  id: string;
  title: string;
  completed: boolean;
  createdAt: Date;
}

export class GetTodoByIdUseCase {
  constructor(private readonly todoRepository: TodoRepository) {}

  async execute(id: string): Promise<GetTodoOutput | null> {
    const todo = await this.todoRepository.findById(id);

    if (!todo) {
      return null; // 見つからなかった
    }

    return {
      id: todo.id,
      title: todo.title,
      completed: todo.completed,
      createdAt: todo.createdAt,
    };
  }
}
