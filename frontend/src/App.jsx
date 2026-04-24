import { Routes, Route, Link } from 'react-router-dom';
import { LineChart, Activity, ShoppingCart } from 'lucide-react';
import Home from './pages/Home';
import Dashboard from './pages/Dashboard';

function App() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-blue-500/30">
      {/* Navigation */}
      <nav className="border-b border-slate-200 bg-white/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="p-1.5 bg-blue-600 rounded-lg group-hover:shadow-[0_0_15px_rgba(37,99,235,0.3)] transition-all">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              PriceWise
            </span>
          </Link>
          <div className="flex items-center gap-8 text-sm font-semibold text-slate-600">
            <Link to="/" className="hover:text-blue-600 transition-colors">Home</Link>
            <Link to="/dashboard" className="hover:text-blue-600 transition-colors">Analytics</Link>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 pt-8 pb-12">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/dashboard/:productId" element={<Dashboard />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
