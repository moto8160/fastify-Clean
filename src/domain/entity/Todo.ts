// ============================================================
// Entity（エンティティ）: クリーンアーキテクチャの最も内側の層
// ============================================================
// - ビジネスの「核」となるデータ構造とルールを定義する
// - 外部（DB、API、フレームワーク）に一切依存しない
// - 「Todoとは何か？」をコードで表現する

/**
 * Todo エンティティ
 *
 * 不変(immutable)にすることで、意図しない変更を防ぐ。
 * 変更したい場合は「新しいTodoを作って返す」パターンを使う。
 */
export class Todo {
  // readonly にして外部から直接書き換えられないようにする
  readonly id: string;
  readonly title: string;
  readonly completed: boolean;
  readonly createdAt: Date;

  constructor(params: { id: string; title: string; completed?: boolean; createdAt?: Date }) {
    // ---- ビジネスルール: タイトルは空にできない ----
    if (!params.title || params.title.trim().length === 0) {
      throw new Error('Todoのタイトルは空にできません');
    }

    this.id = params.id;
    this.title = params.title.trim();
    this.completed = params.completed ?? false; // デフォルトは未完了
    this.createdAt = params.createdAt ?? new Date();
  }

  // ----- ビジネスロジック（振る舞い） -----

  /** 完了にする → 新しい Todo を返す（元のオブジェクトは変えない） */
  markAsCompleted(): Todo {
    return new Todo({
      id: this.id,
      title: this.title,
      completed: true,
      createdAt: this.createdAt,
    });
  }

  /** 未完了に戻す */
  markAsIncomplete(): Todo {
    return new Todo({
      id: this.id,
      title: this.title,
      completed: false,
      createdAt: this.createdAt,
    });
  }

  /** タイトルを変更する */
  changeTitle(newTitle: string): Todo {
    return new Todo({
      id: this.id,
      title: newTitle,
      completed: this.completed,
      createdAt: this.createdAt,
    });
  }
}
