import { useEffect, useState } from 'react';
import Login from './pages/Login';
import Modules from './pages/Modules';
import LeadsCollector from './pages/LeadsCollector';
import supabase from './utils/supabase';

type Page = 'modules' | 'leads';

export default function App() {
  const [token] = useState(localStorage.getItem('token'));
  const [page, setPage] = useState<Page>('modules');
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

  const content = page === 'modules' ? <Modules onOpenLeads={() => setPage('leads')} /> : <LeadsCollector />;

  return (
    <>
      {content}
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