import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, TrendingDown, BellRing, BrainCircuit, ArrowRight, Loader2 } from 'lucide-react';
import API_BASE_URL from '../api';

export default function Home() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!url.includes('amazon.in') && !url.includes('amazon.com') && !url.includes('ajio.com') && !url.includes('myntra.com')) {
      setError('Please enter a valid Amazon or supported store URL.');
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      // Call backend to add product
      const res = await fetch(`${API_BASE_URL}/add-product`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });
      
      const data = await res.json();
      
      if (data.success) {
        navigate(`/dashboard/${data.productId}`);
      } else {
        throw new Error(data.error || 'Failed to process product');
      }
    } catch (err) {
      setError('Failed to connect to the prediction server. Ensure backend is running.');
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] px-4">
      {/* Hero Section */}
      <div className="text-center max-w-4xl mb-16 relative">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-100 rounded-full blur-[120px] -z-10 opacity-70"></div>
        
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-slate-200 text-slate-600 text-xs font-bold mb-8 uppercase tracking-widest shadow-sm">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
          </span>
          AI-Powered Price Analytics
        </div>
        
        <h1 className="text-6xl md:text-8xl font-black tracking-tighter mb-6 leading-tight text-slate-900">
          Track Prices.<br />
          <span className="gradient-text-accent">Time it Right.</span>
        </h1>
        
        <p className="text-xl md:text-2xl text-slate-500 mb-12 leading-relaxed max-w-2xl mx-auto font-medium">
          Advanced forecasting models for Amazon. 
          Stop guessing when a product is at its lowest price.
        </p>

        {/* Search Bar */}
        <form onSubmit={handleSubmit} className="relative max-w-2xl mx-auto group">
          <div className="absolute -inset-1 bg-gradient-to-r from-blue-500/20 to-purple-600/20 rounded-2xl blur-lg opacity-0 group-hover:opacity-100 transition duration-500"></div>
          <div className="relative glass-panel rounded-2xl p-2 flex items-center bg-white shadow-xl border border-slate-200">
            <div className="pl-4 pr-2 text-slate-400">
              <Search className="w-6 h-6" />
            </div>
            <input
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Paste product URL..."
              className="flex-1 bg-transparent border-none outline-none text-slate-900 placeholder:text-slate-400 py-4 text-lg font-medium"
            />
            <button
              type="submit"
              disabled={loading}
              className="bg-slate-900 text-white hover:bg-slate-800 px-8 py-4 rounded-xl font-bold transition-all flex items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed text-lg shadow-md"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Analyzing
                </>
              ) : (
                <>
                  Track
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </div>
          {error && <p className="text-red-400 text-sm mt-4 text-left pl-6 font-medium">{error}</p>}
        </form>
      </div>

      {/* Features Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl w-full mt-8">
        <div className="bento-card p-8 group">
          <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform border border-blue-100">
            <BrainCircuit className="w-6 h-6 text-blue-600" />
          </div>
          <h3 className="text-xl font-bold mb-3 text-slate-900">AI Forecasting</h3>
          <p className="text-slate-500 text-sm leading-relaxed font-medium">
            Our Llama-based AI model predicts future prices with high confidence up to 14 days ahead.
          </p>
        </div>
        
        <div className="bento-card p-8 group">
          <div className="w-12 h-12 rounded-full bg-purple-50 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform border border-purple-100">
            <TrendingDown className="w-6 h-6 text-purple-600" />
          </div>
          <h3 className="text-xl font-bold mb-3 text-slate-900">Smart Engine</h3>
          <p className="text-slate-500 text-sm leading-relaxed font-medium">
            Instantly know whether to "Buy Now" or "Wait" based on real-time market data analysis.
          </p>
        </div>

        <div className="bento-card p-8 group">
          <div className="w-12 h-12 rounded-full bg-amber-50 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform border border-amber-100">
            <BellRing className="w-6 h-6 text-amber-600" />
          </div>
          <h3 className="text-xl font-bold mb-3 text-slate-900">Live Alerts</h3>
          <p className="text-slate-500 text-sm leading-relaxed font-medium">
            Set custom thresholds and get immediate ping alerts before flash sales disappear.
          </p>
        </div>
      </div>
    </div>
  );
}
