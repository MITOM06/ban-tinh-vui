import { createRoot } from 'react-dom/client'
import App from './App'
import { startFx } from './fx'
import './fonts.css'
import './styles.css'
createRoot(document.getElementById('root')!).render(<App />)
startFx() // WebGPU nếu có; không có thì giữ nền CSS
