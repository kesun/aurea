import { QueryClientProvider } from '@tanstack/react-query'
import { client } from './api/library'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { App } from './App'
import { mount } from './controller.js'
import './styles/app.css'
const root = createRoot(document.getElementById('app')!)
flushSync(() =>
  root.render(
    <QueryClientProvider client={client}>
      <App />
    </QueryClientProvider>,
  ),
)
mount()
