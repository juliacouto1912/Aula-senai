import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Calendar, CheckCircle2, Circle, Clock, Download, Home, Lightbulb, ListTodo, Pause, Play, Plus, RefreshCw, RotateCcw, Target, Trash2 } from 'lucide-react';
import confetti from 'canvas-confetti';

type Tab = 'inicio' | 'cronometro' | 'organizacao' | 'motivacao';
type Task = { id: string; title: string; subject: string; category: string; dueDate: string; completed: boolean };
type Session = { duration: number; completedAt: string };

const tabs = [
  { id: 'inicio' as Tab, label: 'Inicio', icon: Home },
  { id: 'cronometro' as Tab, label: 'Cronometro', icon: Clock },
  { id: 'organizacao' as Tab, label: 'Organizacao', icon: ListTodo },
  { id: 'motivacao' as Tab, label: 'Motivacao', icon: Lightbulb },
];

const subjects = ['Matematica', 'Portugues', 'Quimica', 'Fisica', 'Historia', 'Biologia', 'Geografia', 'Ingles'];
const categories = ['Prova', 'Trabalho', 'Projeto', 'Exercicios', 'Estudo'];
const quotes = [
  'O sucesso e a soma de pequenos esforcos repetidos todos os dias.',
  'Nao espere a motivacao. Discipline-se e comece agora.',
  'Cada minuto estudando e um investimento no seu futuro.',
  'A procrastinacao rouba seus sonhos. Aja agora.',
  'Pequenos progressos ainda sao progressos.',
  'Disciplina vence motivacao nos dias dificeis.',
];

function loadStorage<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

function formatDate(date: string) {
  if (!date) return '';
  return new Date(`${date}T00:00:00`).toLocaleDateString('pt-BR');
}

function isOverdue(date: string) {
  if (!date) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(`${date}T00:00:00`) < today;
}

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('inicio');

  useEffect(() => {
    document.title = `${tabs.find((tab) => tab.id === activeTab)?.label ?? 'Inicio'} - FocoTotal`;
  }, [activeTab]);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand"><Clock size={26} /><strong>FocoTotal</strong></div>
        <nav className="tabs">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button key={id} className={activeTab === id ? 'active' : ''} onClick={() => setActiveTab(id)}>
              <Icon size={18} /> {label}
            </button>
          ))}
        </nav>
      </header>
      <main>
        {activeTab === 'inicio' && <Start />}
        {activeTab === 'cronometro' && <Timer />}
        {activeTab === 'organizacao' && <Tasks />}
        {activeTab === 'motivacao' && <Motivation />}
      </main>
      <footer>Feito para estudantes que querem vencer a procrastinacao.</footer>
    </div>
  );
}

function Start() {
  return (
    <section className="stack center">
      <Target size={64} className="hero-icon" />
      <h1>Foco na Produtividade</h1>
      <p className="lede">Organize seus estudos, mantenha o foco e transforme tempo em resultados.</p>
      <div className="cards three">
        <article><Clock /><h3>Pomodoro</h3><p>Blocos de foco para estudar com constancia e pausas planejadas.</p></article>
        <article><ListTodo /><h3>Tarefas</h3><p>Registre atividades, datas, materias e acompanhe seu progresso.</p></article>
        <article><Lightbulb /><h3>Motivacao</h3><p>Frases curtas para retomar o ritmo quando bater a resistencia.</p></article>
      </div>
    </section>
  );
}

function Timer() {
  const [minutes, setMinutes] = useState(25);
  const [left, setLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [sessions, setSessions] = useState<Session[]>(() => loadStorage('focototal-sessions', []));

  useEffect(() => localStorage.setItem('focototal-sessions', JSON.stringify(sessions)), [sessions]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setLeft((value) => {
        if (value <= 1) {
          window.clearInterval(id);
          setRunning(false);
          setSessions((items) => [{ duration: minutes, completedAt: new Date().toISOString() }, ...items].slice(0, 10));
          confetti({ particleCount: 90, spread: 70, origin: { y: 0.65 } });
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, minutes]);

  const formatted = `${Math.floor(left / 60).toString().padStart(2, '0')}:${(left % 60).toString().padStart(2, '0')}`;
  const progress = ((minutes * 60 - left) / (minutes * 60)) * 100;

  function chooseTime(value: number) {
    setMinutes(value);
    setLeft(value * 60);
    setRunning(false);
  }

  return (
    <section className="stack center narrow">
      <h1>Cronometro de Foco</h1>
      <div className="segmented">{[15, 25, 45, 60].map((value) => <button key={value} className={minutes === value ? 'active' : ''} disabled={running} onClick={() => chooseTime(value)}>{value === 60 ? '1 hora' : `${value} min`}</button>)}</div>
      <div className="timer" style={{ background: `conic-gradient(var(--primary) ${progress}%, var(--muted) 0)` }}><span>{formatted}</span></div>
      <div className="actions">
        <button className="primary" onClick={() => { if (left === 0) setLeft(minutes * 60); setRunning(!running); }}>{running ? <Pause /> : <Play />} {running ? 'Pausar' : 'Iniciar'}</button>
        <button onClick={() => { setRunning(false); setLeft(minutes * 60); }}><RotateCcw /> Resetar</button>
      </div>
      {sessions.length > 0 && <div className="panel"><strong>{sessions.reduce((sum, item) => sum + item.duration, 0)} min estudados</strong>{sessions.map((item, index) => <p key={index}>{item.duration} min - {new Date(item.completedAt).toLocaleString('pt-BR')}</p>)}</div>}
    </section>
  );
}

function Tasks() {
  const [tasks, setTasks] = useState<Task[]>(() => loadStorage('focototal-tasks', []));
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState(subjects[0]);
  const [category, setCategory] = useState(categories[0]);
  const [dueDate, setDueDate] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => localStorage.setItem('focototal-tasks', JSON.stringify(tasks)), [tasks]);

  const visible = useMemo(() => tasks.filter((task) => {
    if (filter === 'pending') return !task.completed;
    if (filter === 'completed') return task.completed;
    if (filter === 'overdue') return !task.completed && isOverdue(task.dueDate);
    return true;
  }).sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999')), [tasks, filter]);

  function addTask() {
    if (!title.trim()) return;
    setTasks((items) => [...items, { id: crypto.randomUUID(), title: title.trim(), subject, category, dueDate, completed: false }]);
    setTitle('');
    setDueDate('');
  }

  function exportCsv() {
    const rows = [['Titulo', 'Disciplina', 'Tipo', 'Data', 'Status'], ...tasks.map((task) => [task.title, task.subject, task.category, task.dueDate || 'Sem data', task.completed ? 'Concluida' : 'Pendente'])];
    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'focototal-tarefas.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="stack wide">
      <div className="center"><h1>Organize suas Tarefas</h1><p className="lede">Gerencie provas, trabalhos e estudos em um so lugar.</p></div>
      <div className="panel form-grid">
        <input value={title} onChange={(event) => setTitle(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && addTask()} placeholder="Ex: estudar derivadas" />
        <select value={subject} onChange={(event) => setSubject(event.target.value)}>{subjects.map((item) => <option key={item}>{item}</option>)}</select>
        <select value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select>
        <input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
        <button className="primary" onClick={addTask}><Plus />Adicionar</button>
      </div>
      <div className="toolbar"><select value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">Todas</option><option value="pending">Pendentes</option><option value="completed">Concluidas</option><option value="overdue">Atrasadas</option></select><button onClick={exportCsv}><Download />Exportar CSV</button></div>
      <div className="task-list">
        {visible.length === 0 ? <p className="empty">Nenhuma tarefa encontrada.</p> : visible.map((task) => <article key={task.id} className={isOverdue(task.dueDate) && !task.completed ? 'task overdue' : 'task'}><button onClick={() => setTasks((items) => items.map((item) => item.id === task.id ? { ...item, completed: !item.completed } : item))}>{task.completed ? <CheckCircle2 /> : <Circle />}</button><div><strong className={task.completed ? 'done' : ''}>{task.title}</strong><p><BookOpen size={14} /> {task.subject} - {task.category} {task.dueDate && `- ${formatDate(task.dueDate)}`}</p></div><button onClick={() => setTasks((items) => items.filter((item) => item.id !== task.id))}><Trash2 /></button></article>)}
      </div>
    </section>
  );
}

function Motivation() {
  const [index, setIndex] = useState(0);
  return (
    <section className="stack center narrow">
      <h1>Mantenha-se Motivado</h1>
      <blockquote>{quotes[index]}</blockquote>
      <button className="primary" onClick={() => setIndex((value) => (value + 1) % quotes.length)}><RefreshCw /> Nova frase</button>
    </section>
  );
}

export default App;
