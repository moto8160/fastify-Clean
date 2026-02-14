// ============================================================
// UseCase: UpdateTodo（Todo を更新する）
// ============================================================
// タイトル変更や完了状態の切り替えを行う

import { TodoRepository } from '../domain/repository/TodoRepository';

export interface UpdateTodoInput {
  id: string;
  title?: string; // 変更しない場合は省略可
  completed?: boolean; // 変更しない場合は省略可
}

export interface UpdateTodoOutput {
  id: string;
  title: string;
  completed: boolean;
  createdAt: Date;
}

export class UpdateTodoUseCase {
  constructor(private readonly todoRepository: TodoRepository) {}

  async execute(input: UpdateTodoInput): Promise<UpdateTodoOutput> {
    // 1. 既存の Todo を取得
    const existing = await this.todoRepository.findById(input.id);
    if (!existing) {
      throw new Error(`Todo（ID: ${input.id}）が見つかりません`);
    }

    // 2. Entity のメソッドを使って変更（直接プロパティを書き換えない！）
    let updated = existing;

    if (input.title !== undefined) {
      updated = updated.changeTitle(input.title);
    }

    if (input.completed !== undefined) {
      updated = input.completed ? updated.markAsCompleted() : updated.markAsIncomplete();
    }

    // 3. 保存
    const saved = await this.todoRepository.save(updated);

    return {
      id: saved.id,
      title: saved.title,
      completed: saved.completed,
      createdAt: saved.createdAt,
    };
  }
}
