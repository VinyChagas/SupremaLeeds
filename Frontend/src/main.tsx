import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.scss' // ou './index.scss' se estiver usando SCSS

// Renderização principal da aplicação React
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)