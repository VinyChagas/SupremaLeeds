import { useEffect, useState } from 'react';
import Login from './pages/Login';
import Modules, { type AppView } from './pages/Modules';
import supabase from './utils/supabase';

export default function App() {
  const [token] = useState(localStorage.getItem('token'));
  const [view, setView] = useState<AppView>('dashboard');
  const [todos, setTodos] = useState<any[]>([]);

  if (!token) return <Login onLoggedIn={() => window.location.reload()} />;

  useEffect(() => {
    async function getTodos() {
      const { data, error } = await supabase.from('todos').select();
      if (error) {
        console.error('Erro ao buscar todos:', error);
        return;
      }
      if (data && data.length > 1) {
        setTodos(data);
      }
    }

    getTodos();
  }, []);

  return (
    <>
      <Modules currentView={view} onNavigate={setView} />
      {todos.length > 0 && (
        <div>
          {todos.map((todo) => (
            <li key={todo.id ?? JSON.stringify(todo)}>{todo.title ?? JSON.stringify(todo)}</li>
          ))}
        </div>
      )}
    </>
  );
}