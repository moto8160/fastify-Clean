// ============================================================
// InMemoryTodoRepository: TodoRepository の「メモリ保存」実装
// ============================================================
// - infrastructure層 = 具体的な技術の実装を置く層
// - domain層の TodoRepository インターフェースを「実装(implements)」する
// - Map を使ってメモリ上にデータを保存する（サーバー再起動で消える）
//
//   【依存の方向（依存性逆転の原則: DIP）】
//     この実装クラス → domain/TodoRepository（インターフェース）
//     外側 → 内側   ✅ OK！
//
//   UseCase は TodoRepository インターフェースだけ知っていて、
//   この InMemoryTodoRepository の存在を知らない。
//   だから後で PostgresTodoRepository に差し替えても UseCase は変わらない。

import { Todo } from '../../domain/entity/Todo';
import { TodoRepository } from '../../domain/repository/TodoRepository';

export class InMemoryTodoRepository implements TodoRepository {
  // Map<id, Todo> でメモリ上に保存
  private store = new Map<string, Todo>();

  async save(todo: Todo): Promise<Todo> {
    // Map に id をキーとして保存（新規も更新も同じ）
    this.store.set(todo.id, todo);
    return todo;
  }

  async findById(id: string): Promise<Todo | null> {
    return this.store.get(id) ?? null;
  }

  async findAll(): Promise<Todo[]> {
    // Map の値をすべて配列にして、作成日時順に並べる
    return Array.from(this.store.values()).sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
    );
  }

  async deleteById(id: string): Promise<boolean> {
    return this.store.delete(id);
  }
}
