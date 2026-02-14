// ============================================================
// UseCase: GetAllTodos（Todo を全件取得する）
// ============================================================

import { TodoRepository } from '../domain/repository/TodoRepository';

export interface TodoOutput {
  id: string;
  title: string;
  completed: boolean;
  createdAt: Date;
}

export class GetAllTodosUseCase {
  constructor(private readonly todoRepository: TodoRepository) {}

  async execute(): Promise<TodoOutput[]> {
    const todos = await this.todoRepository.findAll();

    // Entity → 出力用のデータに変換して返す
    return todos.map((todo) => ({
      id: todo.id,
      title: todo.title,
      completed: todo.completed,
      createdAt: todo.createdAt,
    }));
  }
}
