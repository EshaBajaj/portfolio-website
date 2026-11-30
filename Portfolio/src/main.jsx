import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { hideSplash } from './lib/splash'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)

// The app has painted its first frame; fade out the logo splash from index.html.
requestAnimationFrame(() => requestAnimationFrame(hideSplash))
