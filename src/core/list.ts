export interface Todo {
  text: string;
  done: boolean;
}

// The line above the list.
export function describeList(todos: readonly Todo[]): string {
  const left = todos.filter((todo) => !todo.done).length;
  if (todos.length === 0) return "Nothing to do. Enjoy it.";
  return left === 0 ? "All done." : `${String(left)} left to do.`;
}
