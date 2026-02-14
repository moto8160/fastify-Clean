// ============================================================
// Presentation層: Fastify ルーター（APIのエンドポイント定義）
// ============================================================
// - 一番外側の層。HTTP リクエストを受け取り、UseCase に処理を委譲する
// - ルーターは UseCase だけを知っている（Repository は知らない）
// - リクエストの解析 → UseCase 実行 → レスポンス返却 だけを担当する
//
// 【REST API 設計】
//   POST   /todos     → 新規作成 (Create)
//   GET    /todos     → 全件取得 (Read)
//   GET    /todos/:id → 1件取得  (Read)
//   PUT    /todos/:id → 更新     (Update)
//   DELETE /todos/:id → 削除     (Delete)

import { FastifyInstance } from 'fastify';
import { CreateTodoUseCase } from '../../usecase/CreateTodoUseCase';
import { GetAllTodosUseCase } from '../../usecase/GetAllTodosUseCase';
import { GetTodoByIdUseCase } from '../../usecase/GetTodoByIdUseCase';
import { UpdateTodoUseCase } from '../../usecase/UpdateTodoUseCase';
import { DeleteTodoUseCase } from '../../usecase/DeleteTodoUseCase';

/**
 * Todo ルーターを Fastify に登録する
 *
 * 各 UseCase をコンストラクタ引数で受け取る（DI）
 * → テスト時にモックの UseCase を渡せる
 */
export function registerTodoRoutes(
  app: FastifyInstance,
  useCases: {
    createTodo: CreateTodoUseCase;
    getAllTodos: GetAllTodosUseCase;
    getTodoById: GetTodoByIdUseCase;
    updateTodo: UpdateTodoUseCase;
    deleteTodo: DeleteTodoUseCase;
  },
) {
  // -------------------------------------------
  // POST /todos — Todo を新規作成
  // -------------------------------------------
  app.post('/todos', async (request, reply) => {
    try {
      const body = request.body as { title?: string };

      if (!body.title) {
        return reply.status(400).send({ error: 'title は必須です' });
      }

      const result = await useCases.createTodo.execute({
        title: body.title,
      });

      // 201 Created で返す
      return reply.status(201).send(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : '不明なエラー';
      return reply.status(400).send({ error: message });
    }
  });

  // -------------------------------------------
  // GET /todos — Todo を全件取得
  // -------------------------------------------
  app.get('/todos', async (_request, reply) => {
    const result = await useCases.getAllTodos.execute();
    return reply.send(result);
  });

  // -------------------------------------------
  // GET /todos/:id — Todo を1件取得
  // -------------------------------------------
  app.get('/todos/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    const result = await useCases.getTodoById.execute(id);

    if (!result) {
      return reply.status(404).send({ error: 'Todo が見つかりません' });
    }

    return reply.send(result);
  });

  // -------------------------------------------
  // PUT /todos/:id — Todo を更新
  // -------------------------------------------
  app.put('/todos/:id', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const body = request.body as {
        title?: string;
        completed?: boolean;
      };

      const result = await useCases.updateTodo.execute({
        id,
        title: body.title,
        completed: body.completed,
      });

      return reply.send(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : '不明なエラー';
      return reply.status(404).send({ error: message });
    }
  });

  // -------------------------------------------
  // DELETE /todos/:id — Todo を削除
  // -------------------------------------------
  app.delete('/todos/:id', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };

      await useCases.deleteTodo.execute(id);

      // 204 No Content（削除成功、返すデータなし）
      return reply.status(204).send();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : '不明なエラー';
      return reply.status(404).send({ error: message });
    }
  });
}
