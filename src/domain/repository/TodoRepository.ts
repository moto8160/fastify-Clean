// ============================================================
// Repository インターフェース: 「依存性逆転の原則（DIP）」の要
// ============================================================
// - domain層に「インターフェース（契約書）」だけを置く
// - 実際の保存処理（メモリ、DB等）は infrastructure 層で実装する
// - こうすることで、ビジネスロジックが「保存方法」に依存しなくなる
//
//   【依存の方向】
//     UseCase → このインターフェース ← InMemoryTodoRepository
//     （内側）      （内側）              （外側：実装）
//
//   内側は外側を知らない。外側が内側のルールに従う。

import { Todo } from '../entity/Todo';

/**
 * TodoRepository インターフェース
 *
 * 「Todoの保存・取得にはこういう操作が必要です」という契約。
 * 実装の詳細（メモリ？DB？API？）はここでは決めない。
 */
export interface TodoRepository {
  /** 保存する（新規作成・更新の両方に対応） */
  save(todo: Todo): Promise<Todo>;

  /** IDで1件取得する。見つからなければ null */
  findById(id: string): Promise<Todo | null>;

  /** 全件取得する */
  findAll(): Promise<Todo[]>;

  /** IDで削除する。削除できたら true */
  deleteById(id: string): Promise<boolean>;
}
