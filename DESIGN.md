# クリーンアーキテクチャ 設計ガイド

> このドキュメントは、このプロジェクトの**実際のコード**を使って  
> クリーンアーキテクチャの設計思想をゼロから解説します。

---

## 目次

1. [そもそもなぜ「設計」するのか？](#1-そもそもなぜ設計するのか)
2. [クリーンアーキテクチャの同心円](#2-クリーンアーキテクチャの同心円)
3. [たった1つの絶対ルール：依存の方向](#3-たった1つの絶対ルール依存の方向)
4. [依存性逆転の原則（DIP）を図で理解する](#4-依存性逆転の原則dipを図で理解する)
5. [依存性の注入（DI）を図で理解する](#5-依存性の注入diを図で理解する)
6. [このプロジェクトの全体像](#6-このプロジェクトの全体像)
7. [レイヤー別 設計判断の解説](#7-レイヤー別-設計判断の解説)
8. [「もし設計しなかったら？」比較で学ぶ](#8-もし設計しなかったら比較で学ぶ)
9. [設計パターンの解説](#9-設計パターンの解説)
10. [よくある疑問 Q&A](#10-よくある疑問-qa)
11. [拡張してみよう：演習課題](#11-拡張してみよう演習課題)

---

## 1. そもそもなぜ「設計」するのか？

### 小さいコードなら設計は不要

```typescript
// これで Todo アプリは完成する。50行で書ける。
const todos: { id: number; title: string; done: boolean }[] = [];

app.post('/todos', (req, res) => {
  todos.push({ id: todos.length + 1, title: req.body.title, done: false });
  res.send('OK');
});

app.get('/todos', (req, res) => {
  res.send(todos);
});
```

**では、なぜわざわざ複数ファイル・複数レイヤーに分けるのか？**

### 理由：コードは「変わる」から

ソフトウェアには3種類の変更がある：

| 変更の種類       | 例                            | 影響               |
| ---------------- | ----------------------------- | ------------------ |
| **ビジネス変更** | 「Todoに期限を追加したい」    | データ構造が変わる |
| **技術変更**     | 「メモリ保存→DB保存にしたい」 | 保存方法が変わる   |
| **UI変更**       | 「REST→GraphQLにしたい」      | 入出力が変わる     |

設計しないと、**1つの変更が全体に波及する**（これを「密結合」という）。

設計すると、**変更の影響範囲が限定される**（これを「疎結合」という）。

```
【密結合】1ファイルに全部書く
  ビジネス変更 → 😱 APIコードもDBコードも全部直す

【疎結合】レイヤーに分ける
  ビジネス変更 → ✅ Entity だけ直す。他は触らない
  技術変更     → ✅ Infrastructure だけ直す。他は触らない
  UI変更       → ✅ Presentation だけ直す。他は触らない
```

---

## 2. クリーンアーキテクチャの同心円

クリーンアーキテクチャは「**同心円**」で表現される。

```
                    ┌─────────────────────────────────┐
                    │        Presentation 層           │
                    │     (Fastify ルーター・API)       │
                    │                                 │
                    │   ┌─────────────────────────┐   │
                    │   │      UseCase 層          │   │
                    │   │   (アプリの機能)          │   │
                    │   │                         │   │
                    │   │   ┌─────────────────┐   │   │
                    │   │   │   Domain 層      │   │   │
                    │   │   │ (ビジネスの核)    │   │   │
                    │   │   │                 │   │   │
                    │   │   │  Todo Entity    │   │   │
                    │   │   │  Repository IF  │   │   │
                    │   │   └─────────────────┘   │   │
                    │   │                         │   │
                    │   └─────────────────────────┘   │
                    │                                 │
                    │  Infrastructure 層               │
                    │  (メモリ保存、DB 等の技術実装)     │
                    └─────────────────────────────────┘
```

**内側ほど「安定」しており、外側ほど「変わりやすい」。**

| 層             | 安定度         | このプロジェクトのファイル           |
| -------------- | -------------- | ------------------------------------ |
| Domain         | ★★★★★ 最安定   | `Todo.ts`, `TodoRepository.ts`（IF） |
| UseCase        | ★★★★☆          | `CreateTodoUseCase.ts` 等            |
| Infrastructure | ★★☆☆☆          | `InMemoryTodoRepository.ts`          |
| Presentation   | ★☆☆☆☆ 最不安定 | `todoRoutes.ts`                      |

---

## 3. たった1つの絶対ルール：依存の方向

> **依存は必ず「外側→内側」に向ける。内側は外側の存在を知らない。**

このルールさえ守れば、クリーンアーキテクチャの本質は理解できたも同然。

### 「依存」とは何か？

「AがBに依存する」とは、**AのコードにBの`import`がある**こと。

```typescript
// AがBに依存している = AのファイルでBをimportしている
import { B } from './B'; // ← A は B の「存在を知っている」
```

### このプロジェクトの依存関係を確認しよう

```
✅ OK な依存 (外側 → 内側)
─────────────────────────────────────────────────────────────
todoRoutes.ts        → CreateTodoUseCase     （Presentation → UseCase）
CreateTodoUseCase.ts → Todo, TodoRepository   （UseCase → Domain）
InMemoryTodoRepo.ts  → Todo, TodoRepository   （Infrastructure → Domain）

❌ NGな依存 (内側 → 外側) ← このプロジェクトにはない！
─────────────────────────────────────────────────────────────
Todo.ts              → InMemoryRepository???  ← 禁止！ありえない
TodoRepository.ts    → Fastify???             ← 禁止！ありえない
```

実際にファイルの `import` を見てみよう：

```typescript
// ---- src/domain/entity/Todo.ts ----
// import 文がゼロ！ 何にも依存していない。これが最内側の証。

// ---- src/domain/repository/TodoRepository.ts ----
import { Todo } from '../entity/Todo';
// ↑ 同じ domain 層の Entity だけに依存。OK！

// ---- src/usecase/CreateTodoUseCase.ts ----
import { Todo } from '../domain/entity/Todo';
import { TodoRepository } from '../domain/repository/TodoRepository';
// ↑ domain 層 (内側) だけに依存。OK！
// ↑ InMemoryTodoRepository (外側) の import はない！

// ---- src/infrastructure/repository/InMemoryTodoRepository.ts ----
import { Todo } from '../../domain/entity/Todo';
import { TodoRepository } from '../../domain/repository/TodoRepository';
// ↑ domain 層 (内側) だけに依存。OK！

// ---- src/presentation/routes/todoRoutes.ts ----
import { CreateTodoUseCase } from '../../usecase/CreateTodoUseCase';
// ↑ usecase 層 (内側) だけに依存。OK！
```

**すべての`import`が「外側→内側」になっている。これがクリーンアーキテクチャ。**

---

## 4. 依存性逆転の原則（DIP）を図で理解する

### 問題：UseCase は「データを保存したい」が、保存方法を知りたくない

```
もし UseCase が直接 InMemoryTodoRepository を使うと...

  CreateTodoUseCase.ts
    import { InMemoryTodoRepository } from "../infrastructure/..."
                                           ↑
                                   内側 → 外側の依存 ❌ ルール違反！
```

### 解決：インターフェースを「内側」に置く

```
  ┌─────────────────────────────────────────────────┐
  │                    Domain 層                     │
  │                                                 │
  │   Todo (Entity)    TodoRepository (Interface)   │
  │                         ↑                       │
  └─────────────────────────┼───────────────────────┘
                            │
            ┌───────────────┼───────────────┐
            │               │               │
            ↓               │               ↓
    UseCase 層              │      Infrastructure 層
    CreateTodoUseCase       │      InMemoryTodoRepository
    (この IF を使う)         │      (この IF を実装する)
```

```typescript
// Domain 層に「契約書（インターフェース）」を置く
interface TodoRepository {
  save(todo: Todo): Promise<Todo>;
  findById(id: string): Promise<Todo | null>;
  findAll(): Promise<Todo[]>;
  deleteById(id: string): Promise<boolean>;
}

// UseCase は「契約書」だけを見る
class CreateTodoUseCase {
  constructor(private repo: TodoRepository) {} // ← 具体名がない！
  //                       ↑ インターフェース型（中身は何でもいい）
}

// Infrastructure は「契約書に従って」実装する
class InMemoryTodoRepository implements TodoRepository {
  //                         ↑ 「契約に従います」宣言
  async save(todo: Todo) {
    /* メモリに保存 */
  }
  async findById(id: string) {
    /* メモリから検索 */
  }
}
```

**これが「依存性逆転」。**

- 普通の発想：「UseCase → 保存実装」に依存しそう
- 逆転の発想：「保存実装 → インターフェース ← UseCase」に依存させる
- **インターフェースを内側に置くことで、依存の方向が逆転する**

### なぜ「逆転」が嬉しいのか？

```
将来、Database に変えたい場合：

  ❌ 逆転なし → UseCase のコードを修正する必要がある
  ✅ 逆転あり → 新しい実装を作るだけ。UseCase は1文字も変わらない

  // 新しい実装を作る
  class PostgresTodoRepository implements TodoRepository {
    async save(todo: Todo) { /* SQL INSERT */ }
  }

  // index.ts で差し替えるだけ
  // const repo = new InMemoryTodoRepository();   // 旧
  const repo = new PostgresTodoRepository(db);     // 新
```

---

## 5. 依存性の注入（DI）を図で理解する

### DIとは？

> **クラスが「自分では `new` しない」。外から渡してもらう。**

```typescript
// ❌ DI なし：自分で new する
class CreateTodoUseCase {
  private repo = new InMemoryTodoRepository(); // 自分で作ってる！
  //                ↑ Infrastructure への直接依存が発生
}

// ✅ DI あり：外から受け取る
class CreateTodoUseCase {
  constructor(private repo: TodoRepository) {} // 外からもらう
  //                        ↑ インターフェース型。中身は知らない
}
```

### DI の「組み立て場所」＝ Composition Root

DIで「誰に何を渡すか」を決める場所が、このプロジェクトの `index.ts`。

```typescript
// src/index.ts（Composition Root）

// ① まず「部品」を作る
const todoRepository = new InMemoryTodoRepository();
//    ↑ ここでだけ具体的な実装クラス名が登場する

// ② 部品を組み立てる（注入する）
const createTodoUseCase = new CreateTodoUseCase(todoRepository);
//                                              ↑ repository を注入
const getAllTodosUseCase = new GetAllTodosUseCase(todoRepository);
const updateTodoUseCase = new UpdateTodoUseCase(todoRepository);

// ③ さらに組み立てる
registerTodoRoutes(app, {
  createTodo: createTodoUseCase, // ← usecase を注入
  getAllTodos: getAllTodosUseCase,
  updateTodo: updateTodoUseCase,
  deleteTodo: deleteTodoUseCase,
});
```

図にするとこう：

```
index.ts が全体を組み立てる（Composition Root）

  InMemoryTodoRepository  ─────────┐
    │                               │
    │ (TodoRepository として注入)    │
    ↓                               │
  CreateTodoUseCase                 │
  GetAllTodosUseCase                │
  UpdateTodoUseCase                 │
  DeleteTodoUseCase                 │
    │                               │
    │ (UseCases として注入)          │
    ↓                               │
  registerTodoRoutes() ─── Fastify  │
    │                               │
    ↓                               │
  HTTP サーバー起動 ←───────────────┘
```

**ポイント：`index.ts` だけが全ての具体クラスを知っている。他のファイルはインターフェース経由。**

---

## 6. このプロジェクトの全体像

### ファイルと依存関係の完全マップ

```
src/
├── domain/                       依存先：なし（最内側）
│   ├── entity/
│   │   └── Todo.ts               ← import なし。完全独立
│   └── repository/
│       └── TodoRepository.ts     ← Todo.ts だけに依存
│
├── usecase/                      依存先：domain のみ
│   ├── CreateTodoUseCase.ts      ← Todo, TodoRepository
│   ├── GetAllTodosUseCase.ts     ← TodoRepository
│   ├── GetTodoByIdUseCase.ts     ← TodoRepository
│   ├── UpdateTodoUseCase.ts      ← TodoRepository
│   └── DeleteTodoUseCase.ts      ← TodoRepository
│
├── infrastructure/               依存先：domain のみ
│   └── repository/
│       └── InMemoryTodoRepo.ts   ← Todo, TodoRepository
│
├── presentation/                 依存先：usecase のみ
│   └── routes/
│       └── todoRoutes.ts         ← 各 UseCase クラス
│
└── index.ts                      全部を知っている（組み立て役）
```

### データの流れ：「Todo を作成する」場合

```
① ユーザーが HTTP リクエストを送る
   POST /todos  { "title": "買い物" }
          │
          ↓
② Presentation 層（todoRoutes.ts）
   リクエストを受け取り、body から title を抽出
   → createTodoUseCase.execute({ title: "買い物" }) を呼ぶ
          │
          ↓
③ UseCase 層（CreateTodoUseCase.ts）
   ID を生成
   → new Todo({ id, title: "買い物" })  で Entity を作成
   → todoRepository.save(todo) で保存を依頼
          │
          ↓
④ Domain 層（Todo.ts）
   constructor 内で「タイトル空チェック」のバリデーション実行
   → OK なら Todo インスタンスを返す
          │
          ↓
⑤ Infrastructure 層（InMemoryTodoRepository.ts）
   Map.set(id, todo) でメモリに保存
          │
          ↓
⑥ 結果が逆方向に返っていく
   InMemory → UseCase → Presentation
          │
          ↓
⑦ HTTP レスポンス
   201 Created  { id, title, completed, createdAt }
```

---

## 7. レイヤー別 設計判断の解説

### 7-1. Domain 層の設計判断

#### 判断①：Entity を `readonly` + 不変（Immutable）にした理由

```typescript
// このプロジェクトの Todo Entity
export class Todo {
  readonly id: string;        // ← readonly！
  readonly title: string;
  readonly completed: boolean;
  readonly createdAt: Date;

  markAsCompleted(): Todo {
    return new Todo({ ... });  // ← 新しいオブジェクトを返す
  }
}
```

**なぜ？**

```typescript
// ❌ もし mutable（書き換え可能）だったら...
const todo = new Todo({ id: '1', title: '買い物' });
todo.title = ''; // バリデーションを迂回して空にできてしまう！
todo.completed = true; // 誰がいつ変えたかわからない

// ✅ immutable なら...
const todo = new Todo({ id: '1', title: '買い物' });
// todo.title = "";  ← コンパイルエラー！readonly だから変えられない
const updated = todo.changeTitle('新しい'); // 必ず constructor を通る → バリデーション安全
```

#### 判断②：バリデーションを Entity の constructor に書いた理由

```typescript
constructor(params) {
  if (!params.title || params.title.trim().length === 0) {
    throw new Error("Todoのタイトルは空にできません");
  }
}
```

**なぜ？**

- Entity が「不正な状態」で存在できなくなる
- UseCase でも Presentation でもバリデーションを忘れても安全
- 「Todo は必ず有効」という保証がコードに組み込まれる

#### 判断③：Repository のインターフェースを Domain 層に置いた理由

```
src/domain/repository/TodoRepository.ts  ← ここに置くのがポイント
```

- UseCase が依存しても「内側→内側」になるので OK
- Infrastructure が依存しても「外側→内側」になるので OK
- もし Infrastructure 層に置いてしまうと、UseCase から「外側」に依存してしまう

### 7-2. UseCase 層の設計判断

#### 判断④：1 UseCase = 1 クラスにした理由

```
CreateTodoUseCase.ts    ← 作成だけ
GetAllTodosUseCase.ts   ← 全件取得だけ
UpdateTodoUseCase.ts    ← 更新だけ
DeleteTodoUseCase.ts    ← 削除だけ
```

**なぜ、1つの `TodoService` にまとめなかったのか？**

```typescript
// ❌ 1クラスに全部まとめると...
class TodoService {
  create() { ... }
  getAll() { ... }
  update() { ... }
  delete() { ... }
  archive() { ... }
  // → どんどん太っていく（Fat Service）
  // → 1メソッドの変更で他のメソッドに影響が出る
}

// ✅ 分離すると...
class CreateTodoUseCase { execute() { ... } }
class UpdateTodoUseCase { execute() { ... } }
// → 各クラスが小さくて理解しやすい
// → テストも書きやすい（1クラス = 1機能）
// → 変更の影響範囲が限定される
```

これは**単一責任の原則（SRP: Single Responsibility Principle）**。

#### 判断⑤：Input/Output 型を UseCase ごとに定義した理由

```typescript
// CreateTodoUseCase.ts
interface CreateTodoInput { title: string; }
interface CreateTodoOutput { id: string; title: string; ... }
```

**なぜ Entity をそのまま返さないのか？**

```typescript
// ❌ Entity をそのまま返すと...
async execute(): Promise<Todo> {
  return todo;
}
// → Presentation 層が Entity のメソッド (markAsCompleted) にアクセスできてしまう
// → Entity の構造を変えると、全層に影響が出る

// ✅ Output（DTO）を返すと...
async execute(): Promise<CreateTodoOutput> {
  return { id: todo.id, title: todo.title, ... };
}
// → Presentation 層には必要最低限のデータだけ渡す
// → Entity の内部構造を変えても、Output が同じなら影響なし
```

#### 判断⑥：Entity のメソッドを使って変更する理由

```typescript
// UpdateTodoUseCase.ts
let updated = existing;
if (input.title !== undefined) {
  updated = updated.changeTitle(input.title); // ← Entity のメソッドを使う
}
if (input.completed !== undefined) {
  updated = input.completed
    ? updated.markAsCompleted() // ← Entity のメソッドを使う
    : updated.markAsIncomplete();
}
```

**なぜ直接プロパティを変更しないのか？**

```typescript
// ❌ 直接変更すると...
existing.title = input.title; // readonly なのでコンパイルエラーになるが、
existing.completed = true; // もし mutable なら、バリデーションを迂回する

// ✅ メソッド経由なら...
updated = existing.changeTitle(input.title);
// → changeTitle() 内で new Todo() が呼ばれ、constructor のバリデーションが走る
// → 空タイトルなら自動的にエラーになる
```

### 7-3. Infrastructure 層の設計判断

#### 判断⑦：`implements` で「契約に従う」と宣言する理由

```typescript
export class InMemoryTodoRepository implements TodoRepository {
  //                                 ↑ これが大事
}
```

`implements` をつけると：

- インターフェースに定義された全メソッドを実装しないとコンパイルエラーになる
- 型チェックによって「契約違反」が自動検出される
- 新しい実装を追加するときも安全

### 7-4. Presentation 層の設計判断

#### 判断⑧：ルーターが UseCase だけに依存する理由

```typescript
// todoRoutes.ts
export function registerTodoRoutes(
  app: FastifyInstance,
  useCases: {
    createTodo: CreateTodoUseCase;   // ← UseCase にだけ依存
    getAllTodos: GetAllTodosUseCase;
  }
) { ... }
```

```typescript
// ❌ もしルーターが Repository を直接使ったら...
app.post('/todos', async (req, reply) => {
  const todo = new Todo({ id: '...', title: req.body.title });
  await repository.save(todo); // ← ルーターが保存処理を知ってしまう
  // バリデーション？ID生成？全部ルーターに書くことになる
});

// ✅ UseCase に任せる
app.post('/todos', async (req, reply) => {
  const result = await useCases.createTodo.execute({ title: req.body.title });
  reply.status(201).send(result);
  // ルーターは「渡して、受け取って、返す」だけ
});
```

### 7-5. index.ts（Composition Root）の設計判断

#### 判断⑨：組み立てを1箇所に集中させた理由

```typescript
// index.ts
const todoRepository = new InMemoryTodoRepository();
const createTodoUseCase = new CreateTodoUseCase(todoRepository);
registerTodoRoutes(app, { createTodo: createTodoUseCase });
```

**なぜ各ファイルで `new` しないのか？**

- `new` する場所 = 具体的な実装名が登場する場所
- 具体名が散らばると、変更時に複数ファイルを修正することになる
- **1箇所に集めておけば、差し替えは1ファイルの修正だけで済む**

```typescript
// 将来の変更：メモリ → PostgreSQL
// index.ts だけ変更すればいい
const todoRepository = new PostgresTodoRepository(dbConnection);
// ↑ この1行だけ変える。UseCase も Presentation も触らない
```

---

## 8. 「もし設計しなかったら？」比較で学ぶ

### ❌ 設計なし：1ファイルに全部書く

```typescript
// app.ts — 全部入り（よくある初心者の書き方）
import Fastify from 'fastify';
const app = Fastify();

const todos: { id: number; title: string; done: boolean }[] = [];
let nextId = 1;

app.post('/todos', async (req, reply) => {
  const { title } = req.body as any;
  if (!title) return reply.status(400).send({ error: 'title必須' });
  const todo = { id: nextId++, title, done: false };
  todos.push(todo);
  return reply.status(201).send(todo);
});

app.get('/todos', async () => todos);

app.put('/todos/:id', async (req, reply) => {
  const id = Number((req.params as any).id);
  const todo = todos.find((t) => t.id === id);
  if (!todo) return reply.status(404).send({ error: 'not found' });
  const { title, done } = req.body as any;
  if (title !== undefined) todo.title = title;
  if (done !== undefined) todo.done = done;
  return reply.send(todo);
});

app.delete('/todos/:id', async (req, reply) => {
  const id = Number((req.params as any).id);
  const idx = todos.findIndex((t) => t.id === id);
  if (idx === -1) return reply.status(404).send({ error: 'not found' });
  todos.splice(idx, 1);
  return reply.status(204).send();
});

app.listen({ port: 3000 });
```

**一見シンプル。でも問題がたくさんある：**

| 問題                     | 具体例                                  |
| ------------------------ | --------------------------------------- |
| テストできない           | DBを使わないテストが書けない            |
| バリデーションが散らばる | 各ルートで `if (!title)` を書く         |
| 変更が全体に波及         | DB保存に変えたい→全ルートを修正         |
| ロジックの重複           | 存在チェックが PUT と DELETE に両方ある |
| 型安全性がない           | `any` だらけ                            |

### ✅ 設計あり：このプロジェクト

```
変更シナリオごとの修正ファイル数を比較

┌────────────────────────┬──────────┬───────────┐
│ 変更シナリオ            │ 設計なし  │ 設計あり   │
├────────────────────────┼──────────┼───────────┤
│ DB保存に変更            │ 全ルート  │ 1ファイル  │
│ 「期限」フィールド追加   │ 全ルート  │ Entity    │
│ GraphQLに変更           │ 全書直し  │ Pres.層   │
│ バリデーション追加       │ 各ルート  │ Entity    │
│ テスト追加              │ 困難     │ 容易      │
└────────────────────────┴──────────┴───────────┘
```

---

## 9. 設計パターンの解説

このプロジェクトで使われている設計パターンを一つずつ解説。

### パターン 1：Repository パターン

**目的**：データの保存・取得方法を隠蔽する

```
       UseCase
         │
         │ 「保存して」「取得して」（何に保存するかは知らない）
         ↓
   TodoRepository (IF)
         ↑
         │ 「私が保存します」（方法は私が知ってる）
         │
  InMemoryTodoRepository
```

このプロジェクトのコード：

```typescript
// 契約（インターフェース）
interface TodoRepository {
  save(todo: Todo): Promise<Todo>;
  findById(id: string): Promise<Todo | null>;
  findAll(): Promise<Todo[]>;
  deleteById(id: string): Promise<boolean>;
}

// 実装（メモリ版）
class InMemoryTodoRepository implements TodoRepository {
  private store = new Map<string, Todo>();
  async save(todo: Todo) {
    this.store.set(todo.id, todo);
    return todo;
  }
  // ...
}
```

### パターン 2：DTO（Data Transfer Object）パターン

**目的**：レイヤー間で「必要最低限のデータだけ」をやり取りする

```typescript
// DTO = 入力用
interface CreateTodoInput {
  title: string; // UseCase に必要な情報だけ
}

// DTO = 出力用
interface CreateTodoOutput {
  id: string;
  title: string;
  completed: boolean;
  createdAt: Date;
  // Entity のメソッド (markAsCompleted 等) は含まない → 安全
}
```

```
Presentation   →  CreateTodoInput  →  UseCase
                                        │
                                        ↓
Presentation   ←  CreateTodoOutput ←  UseCase
```

### パターン 3：Composition Root パターン

**目的**：オブジェクトの生成と依存関係の組み立てを1箇所にまとめる

```typescript
// src/index.ts — Composition Root
//
// 「工場」のイメージ：
//   部品を作る → 組み立てる → 完成品（サーバー）を動かす

// 部品を作る
const repo = new InMemoryTodoRepository();

// 組み立てる
const createUC = new CreateTodoUseCase(repo);
const getAllUC = new GetAllTodosUseCase(repo);

// 完成品を動かす
registerTodoRoutes(app, { createTodo: createUC, getAllTodos: getAllUC });
app.listen({ port: 3000 });
```

### パターン 4：Immutable Object パターン

**目的**：オブジェクトを変更不可にして、予期しない副作用を防ぐ

```typescript
// Todo Entity は immutable
const todo = new Todo({ id: '1', title: '買い物' });

// 変更 = 新しいオブジェクトを作る
const done = todo.markAsCompleted();

// 元のオブジェクトは変わらない
console.log(todo.completed); // false（元のまま）
console.log(done.completed); // true（新しいもの）
```

### なぜこのパターンが大切なのか

```typescript
// ❌ mutable だと...
function processA(todo: Todo) {
  todo.completed = true;  // 知らないうちに変更！
}

function processB(todo: Todo) {
  console.log(todo.completed);  // true?? false?? わからない！
}

const todo = new Todo({ ... });
processA(todo);  // ここで変わる
processB(todo);  // 期待と違う値が入ってる 😱

// ✅ immutable だと...
function processA(todo: Todo): Todo {
  return todo.markAsCompleted();  // 新しいものを返す
}

function processB(todo: Todo) {
  console.log(todo.completed);  // 確実に元のまま ✅
}
```

---

## 10. よくある疑問 Q&A

### Q1：ファイル数が多くなりすぎない？

**A**：確かに小さいアプリには過剰に見える。しかし：

- アプリが成長すると、この構造が**爆発的に効いてくる**
- ファイルが多い ＝ 各ファイルの責任が小さい ＝ 理解しやすい
- 学習目的なら、まずこの構造を知ることが大事

### Q2：Domain 層と UseCase 層の違いがわからない

**A**：判断基準はこう：

```
Do.main 層に書くもの：
  「Todo とは何か？」（フレームワークが変わっても変わらない普遍的なルール）
  - Todo にはタイトルがある
  - タイトルは空にできない
  - Todo は完了にできる

UseCase 層に書くもの：
  「アプリで何ができるか？」（このアプリ固有の操作）
  - Todo を作成して保存する
  - 全 Todo を取得する
  - Todo を更新して保存する
```

もっと簡単に言うと：

```
Domain = 名詞と形容詞（「〜とは何か」「〜でなければならない」）
UseCase = 動詞（「〜する」）
```

### Q3：なぜ Repository のメソッドは `async` なのか？

**A**：今はメモリ保存だから同期で十分。でもインターフェースを `async` にしておけば：

```typescript
// メモリ版：同期的だけど async でも問題なく動く
async save(todo: Todo): Promise<Todo> {
  this.store.set(todo.id, todo);
  return todo;
}

// DB版：本当に非同期が必要
async save(todo: Todo): Promise<Todo> {
  await db.query("INSERT INTO todos ...");  // ← await が必要
  return todo;
}
```

将来の差し替えを考慮した設計。

### Q4：テストはなぜ UseCase 単位で書くの？

**A**：UseCase が「アプリの機能」を表すから。

```
テスト = 「この機能は正しく動くか？」の確認

CreateTodoUseCase のテスト
 = 「Todo を作成する機能は正しく動くか？」
 = タイトルが設定される？ ID が生成される？ 保存される？

UpdateTodoUseCase のテスト
 = 「Todo を更新する機能は正しく動くか？」
 = タイトルが変わる？ 完了状態が変わる？ 存在しないIDでエラー？
```

### Q5：`index.ts` が全部知ってるのは汚くないの？

**A**：意図的にそうしている。

- `index.ts` は「組み立て工場」
- 工場は全ての部品を知っている必要がある
- **その代わり、他のファイルは限定的な知識しか持たない**
- 全体のバランスで見ると、知識が綺麗に分散されている

```
Todo.ts              → 何も知らない（最も無知 = 最も安定）
TodoRepository.ts    → Todo だけ知ってる
CreateTodoUseCase.ts → Todo + TodoRepository を知ってる
todoRoutes.ts        → UseCase を知ってる
index.ts             → 全部知ってる（その代わりここだけ）
```

### Q6：SOLID 原則との関係は？

このプロジェクトで実践されている SOLID 原則：

| 原則  | 名前                       | このプロジェクトでの例                  |
| ----- | -------------------------- | --------------------------------------- |
| **S** | 単一責任の原則             | 1 UseCase = 1クラス                     |
| **O** | 開放閉鎖の原則             | 新 Repository 追加 = 既存コード変更なし |
| **L** | リスコフの置換原則         | InMemory も Postgres も同じ IF          |
| **I** | インターフェース分離の原則 | TodoRepository は必要最小限の4メソッド  |
| **D** | 依存性逆転の原則           | Repository IF を Domain 層に置く        |

---

## 11. 拡張してみよう：演習課題

### 演習 1（初級）：Todo に「メモ（description）」を追加する

**修正ファイル予測：**

1. `Todo.ts` — `description` フィールドを追加
2. `CreateTodoUseCase.ts` — Input/Output に追加
3. `todoRoutes.ts` — リクエストから description を受け取る

**ヒント**：Entity の `changeDescription()` メソッドも作ってみよう。

### 演習 2（初級）：完了した Todo だけ取得する UseCase を作る

1. `GetCompletedTodosUseCase.ts` を新規作成
2. `todoRoutes.ts` に `GET /todos/completed` を追加
3. `index.ts` で組み立て

**ヒント**：Repository に新メソッドを追加するか、`findAll()` の結果を filter するか、2つのアプローチがある。どちらが良いか考えてみよう。

### 演習 3（中級）：ファイル保存の Repository を作る

1. `FileTodoRepository.ts` を新規作成（`fs`モジュールで JSON ファイルに保存）
2. `implements TodoRepository` をつける
3. `index.ts` で差し替える

**確認ポイント**：UseCase のコードを**1行も変更せずに**動くか？

### 演習 4（中級）：Todo に「優先度（priority: high/medium/low）」を追加する

1. `Priority` 型を定義（`type Priority = "high" | "medium" | "low"`）
2. Entity に追加
3. UseCase の Input/Output に追加
4. ルーターで受け取り

**考えよう**：

- `Priority` は Domain 層のどこに定義する？
- デフォルト値は何にする？ 誰が決める？

### 演習 5（上級）：テストを Jest で書き直す

1. `npm install --save-dev jest ts-jest @types/jest`
2. `jest.config.js` を作成
3. `describe` / `test` / `expect` に書き換え

**確認ポイント**：テストの構造（準備→実行→検証）は自作テストと同じか？

---

## まとめ：3つだけ覚えて帰ろう

### ① 依存は「外→内」

```
内側は外側を知らない。外側が内側のルールに従う。
```

### ② インターフェースで繋ぐ

```
具体実装を直接使わず、「契約（インターフェース）」経由でやり取りする。
→ 後から差し替えられる。テストもしやすい。
```

### ③ 組み立ては1箇所で

```
index.ts（Composition Root）だけが全ての具体クラスを知っている。
他のファイルはインターフェース経由で疎結合。
```

この3つが分かれば、クリーンアーキテクチャの本質は掴めています！
