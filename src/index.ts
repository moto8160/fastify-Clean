// ============================================================
// エントリーポイント（アプリの起動ファイル）
// ============================================================
// ここで「依存性の組み立て（Composition Root）」を行う。
//
// 【Composition Root とは？】
// - 各層のクラスを「new」して繋ぎ合わせる唯一の場所
// - アプリ全体で「誰が誰に依存するか」をここだけで決定する
// - 各層のコードは互いの具体クラスを知らない（インターフェース経由）
//
// 【依存の流れ】
//   InMemoryTodoRepository（実装）
//     ↓ 注入
//   各 UseCase
//     ↓ 注入
//   todoRoutes（ルーター）
//     ↓ 登録
//   Fastify（サーバー）

import Fastify from 'fastify';

// Infrastructure（外側）
import { InMemoryTodoRepository } from './infrastructure/repository/InMemoryTodoRepository';

// UseCase（中間）
import { CreateTodoUseCase } from './usecase/CreateTodoUseCase';
import { GetAllTodosUseCase } from './usecase/GetAllTodosUseCase';
import { GetTodoByIdUseCase } from './usecase/GetTodoByIdUseCase';
import { UpdateTodoUseCase } from './usecase/UpdateTodoUseCase';
import { DeleteTodoUseCase } from './usecase/DeleteTodoUseCase';

// Presentation（外側）
import { registerTodoRoutes } from './presentation/routes/todoRoutes';

// ============================================================
// 1. 依存性の組み立て (Composition Root)
// ============================================================

// Repository: メモリに保存する実装を使う
const todoRepository = new InMemoryTodoRepository();

// UseCase: Repository を注入して生成
const createTodoUseCase = new CreateTodoUseCase(todoRepository);
const getAllTodosUseCase = new GetAllTodosUseCase(todoRepository);
const getTodoByIdUseCase = new GetTodoByIdUseCase(todoRepository);
const updateTodoUseCase = new UpdateTodoUseCase(todoRepository);
const deleteTodoUseCase = new DeleteTodoUseCase(todoRepository);

// ============================================================
// 2. Fastify サーバーの作成とルート登録
// ============================================================

const app = Fastify({ logger: true });

// ルーターに UseCase を注入して登録
registerTodoRoutes(app, {
  createTodo: createTodoUseCase,
  getAllTodos: getAllTodosUseCase,
  getTodoById: getTodoByIdUseCase,
  updateTodo: updateTodoUseCase,
  deleteTodo: deleteTodoUseCase,
});

// ============================================================
// 3. サーバー起動
// ============================================================

const start = async () => {
  try {
    await app.listen({ port: 3000, host: '0.0.0.0' });
    console.log('🚀 サーバー起動: http://localhost:3000');
    console.log('');
    console.log('📝 APIエンドポイント:');
    console.log('  POST   /todos     — Todo を作成');
    console.log('  GET    /todos     — 全 Todo を取得');
    console.log('  GET    /todos/:id — Todo を1件取得');
    console.log('  PUT    /todos/:id — Todo を更新');
    console.log('  DELETE /todos/:id — Todo を削除');
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

start();
