import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import './index.css'

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}>
          <div className="card-surface" style={{ maxWidth: 520, width: '100%', padding: 24 }}>
            <h1 style={{ margin: '0 0 8px 0', fontSize: 22, color: '#4A2C00' }}>Terjadi gangguan saat memuat halaman</h1>
            <p style={{ margin: '0 0 12px 0', color: '#7A5A30', fontSize: 15 }}>
              Silakan muat ulang halaman. Jika masih berlanjut, periksa konfigurasi aplikasi.
            </p>
            <pre style={{ margin: 0, padding: 12, borderRadius: 12, background: '#FFF8ED', color: '#A63A3A', fontSize: 12, overflowX: 'auto' }}>
              {String(this.state.error?.message || this.state.error)}
            </pre>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

const rawBase = import.meta.env.BASE_URL || '/'
const basename = rawBase === '/' ? '/' : rawBase.replace(/\/+$/, '')

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppErrorBoundary>
      <BrowserRouter basename={basename}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </AppErrorBoundary>
  </React.StrictMode>
)
