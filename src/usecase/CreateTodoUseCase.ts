// ============================================================
// UseCase: CreateTodo（Todo を新規作成する）
// ============================================================
// - UseCase層はアプリケーションの「ユースケース（使い方）」を表す
// - Entity を使ってビジネスロジックを実行し、Repository に保存を依頼する
// - Repository の「インターフェース」に依存する（実装には依存しない）
//
//   【ポイント】
//   コンストラクタで TodoRepository を受け取る（＝依存性の注入: DI）
//   → テスト時にモック(偽物)に差し替えられる

import { Todo } from '../domain/entity/Todo';
import { TodoRepository } from '../domain/repository/TodoRepository';

/** CreateTodo の入力データ（DTO: Data Transfer Object） */
export interface CreateTodoInput {
  title: string;
}

/** CreateTodo の出力データ */
export interface CreateTodoOutput {
  id: string;
  title: string;
  completed: boolean;
  createdAt: Date;
}

export class CreateTodoUseCase {
  // 依存性の注入 (Dependency Injection)
  // 「どのリポジトリ実装を使うか」は外側から決めてもらう
  constructor(private readonly todoRepository: TodoRepository) {}

  async execute(input: CreateTodoInput): Promise<CreateTodoOutput> {
    // 1. ID を生成（簡易的にタイムスタンプ + ランダム値）
    const id = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

    // 2. Entity を生成（ここでバリデーションも行われる）
    const todo = new Todo({ id, title: input.title });

    // 3. Repository に保存を依頼
    const saved = await this.todoRepository.save(todo);

    // 4. 出力データとして返す（Entity をそのまま返さず、必要な情報だけ返す）
    return {
      id: saved.id,
      title: saved.title,
      completed: saved.completed,
      createdAt: saved.createdAt,
    };
  }
}
