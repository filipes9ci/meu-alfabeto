import { Component, StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import App from './App.tsx';
import { boot } from './storage/store.ts';
/** Se algo inesperado acontecer, a criança vê um convite para recomeçar, e o progresso continua salvo. */
class Safe extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false }; static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? <main className="play reward"><h1>Opa! A Luma tropeçou.</h1><p className="lead">Suas estrelas estão guardadas.</p><button className="btn wide" onClick={() => location.reload()}>Tentar de novo</button></main> : this.props.children; }
}
void boot().then(() => createRoot(document.getElementById('root')!).render(<StrictMode><Safe><App /></Safe></StrictMode>));
if ('serviceWorker' in navigator && import.meta.env.PROD) addEventListener('load', () => { navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}); });
