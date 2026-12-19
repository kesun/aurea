import { QueryClientProvider } from '@tanstack/react-query'
import { client } from './api/library'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './styles/app.css'

createRoot(document.getElementById('app')!).render(
  <QueryClientProvider client={client}>
    <App />
  </QueryClientProvider>,
)
