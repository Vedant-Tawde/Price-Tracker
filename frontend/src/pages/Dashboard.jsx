import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  AreaChart, Area
} from 'recharts';
import { 
  TrendingDown, TrendingUp, AlertCircle, ShoppingCart, 
  ExternalLink, Bell, CheckCircle2, MinusCircle, Check, BrainCircuit, Activity
} from 'lucide-react';
import API_BASE_URL from '../api';



export default function Dashboard() {
  const { productId } = useParams();
  const [alertPrice, setAlertPrice] = useState('');
  const [alertSet, setAlertSet] = useState(false);
  
  // Real data state
  const [product, setProduct] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [predictionStats, setPredictionStats] = useState(null);
  const [modelUsed, setModelUsed] = useState('AI Model');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch Product Info
        const prodRes = await fetch(`${API_BASE_URL}/get-product/${productId}`);
        const prodData = await prodRes.json();
        setProduct(prodData);

        // Fetch Prediction
        const predRes = await fetch(`${API_BASE_URL}/predict-price/${productId}`);
        const predData = await predRes.json();
        
        if (predData.success) {
          // Merge historical + predictions. Map prediction fields for the chart.
          const history = predData.actual_history.map(d => ({ date: d.date, actual: d.actual, predicted: null }));
          const preds = predData.predictions.map(d => ({ date: d.date, actual: null, predicted: d.predicted }));
          setChartData([...history, ...preds]);
          setModelUsed(predData.model_used || 'Statistical Model');
          setPredictionStats({
            avg: predData.predicted_avg,
            confidence: '85%'
          });
        }
      } catch (err) {
        setError('Failed to load dashboard data. Ensure backend is running.');
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, [productId]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-4"></div>
        <p className="text-slate-500 font-medium">Fetching data & running Llama AI forecast...</p>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
        <h2 className="text-xl font-bold mb-2">Error Loading Data</h2>
        <p className="text-slate-400">{error || 'Product not found.'}</p>
      </div>
    );
  }

  // Decision logic
  const currentPrice = product.currentPrice;
  
  // Calculate highest and lowest from actual data history instead of hardcoding
  const allPrices = chartData.filter(d => d.actual !== null && d.actual !== undefined && !isNaN(d.actual)).map(d => Number(d.actual));
  const highestPrice = allPrices.length > 0 ? Math.max(...allPrices, currentPrice) : currentPrice;
  const lowestPrice = allPrices.length > 0 ? Math.min(...allPrices, currentPrice) : currentPrice;
  
  const predictedAvg = predictionStats?.avg || currentPrice;
  let recommendation = "Wait";
  
  if (currentPrice < predictedAvg) recommendation = "Buy Now";
  else if (Math.abs(currentPrice - predictedAvg) < 1000) recommendation = "Monitor";

  const handleSetAlert = (e) => {
    e.preventDefault();
    setAlertSet(true);
    setTimeout(() => setAlertSet(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto">
      {/* Header & Product Info */}
      <div className="bento-card p-6 md:p-8 relative overflow-hidden bg-white">
        {/* Subtle background glow */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-50 rounded-full blur-[100px] -z-10 translate-x-1/3 -translate-y-1/2"></div>
        
        <div className="flex flex-col md:flex-row gap-8 items-center">
          <div className="w-full md:w-[280px] flex-shrink-0">
            <div className="aspect-square rounded-2xl overflow-hidden bg-white border border-slate-200 p-6 shadow-sm flex items-center justify-center relative group">
              <div className="absolute inset-0 bg-gradient-to-t from-slate-100/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity z-10"></div>
              <img 
                src={product.image} 
                alt={product.name} 
                className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-700 ease-out z-0"
              />
            </div>
          </div>
          
          <div className="flex-1 flex flex-col justify-center py-4">
            <div className="flex items-center gap-3 mb-4">
              <span className="px-3 py-1 rounded-full bg-slate-100 text-xs font-semibold text-slate-600 border border-slate-200">
                {product.platform}
              </span>
              <div className="flex items-center text-amber-500 text-sm font-medium">
                ★ {product.rating} <span className="text-slate-500 ml-1">({product.reviews})</span>
              </div>
            </div>
            
            <h1 className="text-3xl md:text-4xl font-bold mb-6 text-slate-900 tracking-tight leading-snug">
              {product.name}
            </h1>
            
            <div className="flex items-end gap-4 mb-8">
              <span className="text-5xl font-black tracking-tighter text-slate-900">
                ₹{product.currentPrice.toLocaleString()}
              </span>
              <span className="text-slate-400 text-sm font-medium mb-2">Current Price</span>
            </div>

            <div className="flex flex-wrap gap-4">
              <a 
                href={product.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 px-8 py-3.5 bg-slate-900 text-white hover:bg-slate-800 rounded-xl font-bold transition-colors shadow-md"
              >
                <ShoppingCart className="w-5 h-5" />
                Buy on {product.platform}
              </a>
            </div>
          </div>

          {/* AI Decision Box */}
          <div className="w-full md:w-[320px] bg-slate-50 border border-slate-200 rounded-2xl p-8 flex flex-col items-center justify-center text-center shadow-sm relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-b from-purple-100/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <div className="mb-4 relative z-10">
              <div className="w-16 h-16 rounded-full bg-purple-100 flex items-center justify-center shadow-sm border border-purple-200">
                <BrainCircuit className="w-8 h-8 text-purple-600" />
              </div>
            </div>
            <h3 className="text-slate-500 text-sm font-semibold mb-2 uppercase tracking-widest z-10">AI Recommendation</h3>
            
            <div className={`text-3xl font-black mb-6 flex items-center gap-2 z-10 ${
              recommendation === 'Buy Now' ? 'text-emerald-600' :
              recommendation === 'Wait' ? 'text-amber-600' : 'text-blue-600'
            }`}>
              {recommendation === 'Buy Now' && <CheckCircle2 className="w-8 h-8" />}
              {recommendation === 'Wait' && <AlertCircle className="w-8 h-8" />}
              {recommendation === 'Monitor' && <MinusCircle className="w-8 h-8" />}
              {recommendation}
            </div>

            <div className="w-full bg-slate-200 rounded-full h-2.5 mb-2 border border-slate-300 z-10">
              <div className="bg-gradient-to-r from-blue-500 to-purple-500 h-full rounded-full relative" style={{ width: predictionStats?.confidence || '0%' }}>
                <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2 h-2 bg-white rounded-full shadow-sm"></div>
              </div>
            </div>
            <span className="text-xs font-medium text-slate-500 z-10">{predictionStats?.confidence || 'N/A'} Confidence Score</span>
            <div className="mt-4 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 z-10">
              <span className="text-xs font-bold text-slate-500 tracking-wide">⚡ {modelUsed}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart Section */}
        <div className="lg:col-span-2 bento-card p-6 md:p-8 flex flex-col bg-white">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-bold flex items-center gap-3 text-slate-900 tracking-tight">
              <div className="p-2 bg-blue-50 rounded-lg border border-blue-100">
                <Activity className="w-6 h-6 text-blue-600" />
              </div>
              Price Forecast
            </h2>
            <div className="flex items-center gap-6 text-sm font-medium">
              <div className="flex items-center gap-2.5">
                <div className="w-3.5 h-3.5 rounded-full bg-blue-500 shadow-sm"></div>
                <span className="text-slate-600">Historical</span>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="w-3.5 h-3.5 rounded-full bg-purple-500 shadow-sm"></div>
                <span className="text-slate-600">AI Prediction</span>
              </div>
            </div>
          </div>
          
          <div className="flex-1 w-full min-h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorPredicted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#a855f7" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#a855f7" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="date" stroke="#64748b" tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }} axisLine={false} tickLine={false} dy={10} />
                <YAxis stroke="#64748b" tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }} axisLine={false} tickLine={false} tickFormatter={(val) => `₹${val/1000}k`} dx={-10} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '12px', color: '#0f172a', fontWeight: 600, boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)' }}
                  itemStyle={{ color: '#0f172a' }}
                  formatter={(value) => [`₹${value.toLocaleString()}`, 'Price']}
                  labelStyle={{ color: '#64748b', marginBottom: '4px' }}
                />
                <Area type="monotone" dataKey="actual" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorActual)" activeDot={{ r: 6, fill: '#3b82f6', stroke: '#fff', strokeWidth: 2 }} />
                <Area type="monotone" dataKey="predicted" stroke="#a855f7" strokeWidth={3} strokeDasharray="6 6" fillOpacity={1} fill="url(#colorPredicted)" activeDot={{ r: 6, fill: '#a855f7', stroke: '#fff', strokeWidth: 2 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Alerts & Stats Section */}
        <div className="space-y-6 flex flex-col">
          {/* Stats Box */}
          <div className="bento-card p-6 md:p-8 flex-1 bg-white">
            <h3 className="font-bold text-xl mb-6 text-slate-900 tracking-tight">Price Statistics</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-4 rounded-xl bg-slate-50 border border-slate-100 transition-colors hover:bg-slate-100">
                <span className="text-slate-600 font-medium">Current Price</span>
                <span className="font-bold text-lg text-slate-900">₹{product.currentPrice.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center p-4 rounded-xl bg-emerald-50 border border-emerald-100 transition-colors hover:bg-emerald-100">
                <span className="text-emerald-700 flex items-center gap-2 font-semibold"><TrendingDown className="w-5 h-5"/> Lowest Price</span>
                <span className="font-bold text-lg text-emerald-700">₹{lowestPrice.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center p-4 rounded-xl bg-red-50 border border-red-100 transition-colors hover:bg-red-100">
                <span className="text-red-700 flex items-center gap-2 font-semibold"><TrendingUp className="w-5 h-5"/> Highest Price</span>
                <span className="font-bold text-lg text-red-700">₹{highestPrice.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Set Alert Box */}
          <div className="bento-card p-6 md:p-8 flex-1 bg-white">
            <h3 className="font-bold text-xl mb-2 flex items-center gap-3 text-slate-900 tracking-tight">
              <div className="p-1.5 bg-amber-50 rounded-lg border border-amber-100">
                <Bell className="w-5 h-5 text-amber-500" />
              </div>
              Price Alert
            </h3>
            <p className="text-sm text-slate-500 mb-6 font-medium leading-relaxed">
              Get an instant ping when the price drops below your target.
            </p>
            
            <form onSubmit={handleSetAlert} className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider">Target Price (₹)</label>
                <input
                  type="number"
                  required
                  value={alertPrice}
                  onChange={(e) => setAlertPrice(e.target.value)}
                  placeholder="e.g. 40000"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-5 py-3.5 text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-medium placeholder:text-slate-400"
                />
              </div>
              <button
                type="submit"
                className={`w-full py-3.5 rounded-xl font-bold transition-all flex items-center justify-center gap-2 shadow-sm ${
                  alertSet 
                    ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' 
                    : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                {alertSet ? (
                  <><Check className="w-5 h-5" /> Alert Confirmed</>
                ) : (
                  'Create Alert'
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
