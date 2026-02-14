// ============================================================
// UseCase: DeleteTodo（Todo を削除する）
// ============================================================

import { TodoRepository } from '../domain/repository/TodoRepository';

export class DeleteTodoUseCase {
  constructor(private readonly todoRepository: TodoRepository) {}

  async execute(id: string): Promise<boolean> {
    // 存在確認
    const existing = await this.todoRepository.findById(id);
    if (!existing) {
      throw new Error(`Todo（ID: ${id}）が見つかりません`);
    }

    return await this.todoRepository.deleteById(id);
  }
}
