// ============================================================
// テスト: UseCase のテスト（シンプルな自作テストランナー）
// ============================================================
// クリーンアーキテクチャの大きなメリット：
//   Repository をインターフェースにしているので、
//   テスト用の InMemoryTodoRepository を注入するだけで
//   DB なしでビジネスロジックをテストできる！

import { InMemoryTodoRepository } from '../infrastructure/repository/InMemoryTodoRepository';
import { CreateTodoUseCase } from '../usecase/CreateTodoUseCase';
import { GetAllTodosUseCase } from '../usecase/GetAllTodosUseCase';
import { GetTodoByIdUseCase } from '../usecase/GetTodoByIdUseCase';
import { UpdateTodoUseCase } from '../usecase/UpdateTodoUseCase';
import { DeleteTodoUseCase } from '../usecase/DeleteTodoUseCase';
import { Todo } from '../domain/entity/Todo';

// ---- テスト用ヘルパー ----
let passCount = 0;
let failCount = 0;

function assert(condition: boolean, message: string) {
  if (condition) {
    console.log(`  ✅ ${message}`);
    passCount++;
  } else {
    console.log(`  ❌ ${message}`);
    failCount++;
  }
}

// ============================================================
// テスト実行
// ============================================================

async function runTests() {
  console.log('====================================');
  console.log(' クリーンアーキテクチャ Todo テスト');
  console.log('====================================\n');

  // ------ Entity のテスト ------
  console.log('📦 Entity: Todo');
  {
    const todo = new Todo({ id: '1', title: 'テスト' });
    assert(todo.id === '1', 'ID が設定される');
    assert(todo.title === 'テスト', 'タイトルが設定される');
    assert(todo.completed === false, 'デフォルトは未完了');

    const completed = todo.markAsCompleted();
    assert(completed.completed === true, '完了にできる');
    assert(todo.completed === false, '元のオブジェクトは変わらない（不変性）');

    const renamed = todo.changeTitle('新しいタイトル');
    assert(renamed.title === '新しいタイトル', 'タイトルを変更できる');

    try {
      new Todo({ id: '2', title: '' });
      assert(false, '空タイトルでエラーが出る');
    } catch {
      assert(true, '空タイトルでエラーが出る');
    }
  }

  console.log('');

  // ------ UseCase のテスト ------
  // 毎テスト新しい Repository を作ることで、テスト間の干渉を防ぐ

  console.log('🔧 UseCase: CreateTodo');
  {
    const repo = new InMemoryTodoRepository();
    const useCase = new CreateTodoUseCase(repo);

    const result = await useCase.execute({ title: '買い物に行く' });
    assert(result.title === '買い物に行く', 'タイトルが正しく設定される');
    assert(result.completed === false, '作成時は未完了');
    assert(!!result.id, 'ID が生成される');
  }

  console.log('');

  console.log('🔧 UseCase: GetAllTodos');
  {
    const repo = new InMemoryTodoRepository();
    const createUseCase = new CreateTodoUseCase(repo);
    const getAllUseCase = new GetAllTodosUseCase(repo);

    await createUseCase.execute({ title: 'Todo 1' });
    await createUseCase.execute({ title: 'Todo 2' });

    const todos = await getAllUseCase.execute();
    assert(todos.length === 2, '2件の Todo が取得できる');
  }

  console.log('');

  console.log('🔧 UseCase: GetTodoById');
  {
    const repo = new InMemoryTodoRepository();
    const createUseCase = new CreateTodoUseCase(repo);
    const getByIdUseCase = new GetTodoByIdUseCase(repo);

    const created = await createUseCase.execute({ title: '検索テスト' });
    const found = await getByIdUseCase.execute(created.id);

    assert(found !== null, 'ID で Todo が見つかる');
    assert(found?.title === '検索テスト', 'タイトルが一致する');

    const notFound = await getByIdUseCase.execute('存在しないID');
    assert(notFound === null, '存在しない ID は null を返す');
  }

  console.log('');

  console.log('🔧 UseCase: UpdateTodo');
  {
    const repo = new InMemoryTodoRepository();
    const createUseCase = new CreateTodoUseCase(repo);
    const updateUseCase = new UpdateTodoUseCase(repo);

    const created = await createUseCase.execute({ title: '更新前' });

    const updated = await updateUseCase.execute({
      id: created.id,
      title: '更新後',
      completed: true,
    });

    assert(updated.title === '更新後', 'タイトルが更新される');
    assert(updated.completed === true, '完了状態が更新される');
  }

  console.log('');

  console.log('🔧 UseCase: DeleteTodo');
  {
    const repo = new InMemoryTodoRepository();
    const createUseCase = new CreateTodoUseCase(repo);
    const deleteUseCase = new DeleteTodoUseCase(repo);
    const getByIdUseCase = new GetTodoByIdUseCase(repo);

    const created = await createUseCase.execute({ title: '削除テスト' });
    const result = await deleteUseCase.execute(created.id);

    assert(result === true, '削除が成功する');

    const deleted = await getByIdUseCase.execute(created.id);
    assert(deleted === null, '削除後は見つからない');

    try {
      await deleteUseCase.execute('存在しないID');
      assert(false, '存在しない Todo の削除でエラーが出る');
    } catch {
      assert(true, '存在しない Todo の削除でエラーが出る');
    }
  }

  // ------ 結果 ------
  console.log('\n====================================');
  console.log(` 結果: ${passCount} 成功 / ${failCount} 失敗`);
  console.log('====================================');

  if (failCount > 0) {
    process.exit(1);
  }
}

runTests();
