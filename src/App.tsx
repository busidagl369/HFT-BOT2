import React, { useEffect, useState } from 'react';
import io from 'socket.io-client';
import { Activity, TrendingUp, Crosshair, ShieldAlert, Server } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const socket = io();

export default function App() {
  const [dataStream, setDataStream] = useState<any[]>([]);
  const [predictions, setPredictions] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [executions, setExecutions] = useState<any[]>([]);
  const [exits, setExits] = useState<any[]>([]);

  useEffect(() => {
    socket.on('tier01_data', (data) => {
      setDataStream(prev => [...prev.slice(-20), data]);
    });
    socket.on('tier02_pred', (data) => {
      setPredictions(prev => [data, ...prev].slice(0, 10));
    });
    socket.on('tier03_plan', (data) => {
      setPlans(prev => [data, ...prev].slice(0, 10));
    });
    socket.on('tier04_exec', (data) => {
      setExecutions(prev => [data, ...prev].slice(0, 10));
    });
    socket.on('tier05_exit', (data) => {
      setExits(prev => [data, ...prev].slice(0, 10));
    });

    return () => {
      socket.off('tier01_data');
      socket.off('tier02_pred');
      socket.off('tier03_plan');
      socket.off('tier04_exec');
      socket.off('tier05_exit');
    };
  }, []);

  const chartData = dataStream.map(d => ({
    time: new Date(d.timestamp).toLocaleTimeString(),
    bid: d.tick.bid,
    ask: d.tick.ask
  }));

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 p-6 font-sans">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">AI Trading System Architect</h1>
          <p className="text-zinc-400 text-sm mt-1">Multi-Tier Institutional Execution Platform</p>
        </div>
        <div className="flex items-center gap-2 text-emerald-400 text-sm font-medium bg-emerald-400/10 px-3 py-1.5 rounded-full border border-emerald-400/20">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          System Online
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Tier 01 */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 lg:col-span-2 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="w-5 h-5 text-blue-400" />
            <h2 className="font-medium text-zinc-100">Tier 01: Market Data Engine</h2>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="time" stroke="#52525b" fontSize={12} />
                <YAxis domain={['auto', 'auto']} stroke="#52525b" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a' }} />
                <Line type="monotone" dataKey="bid" stroke="#3b82f6" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="ask" stroke="#ef4444" strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Tier 02 */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 shadow-sm overflow-hidden flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-5 h-5 text-purple-400" />
            <h2 className="font-medium text-zinc-100">Tier 02: Prediction Engine</h2>
          </div>
          <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
            {predictions.map((p, i) => (
              <div key={i} className="bg-zinc-950 border border-zinc-800/50 p-3 rounded-lg text-sm">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-mono text-xs text-zinc-500">{p.prediction_id}</span>
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${p.direction === 'up' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
                    {p.direction.toUpperCase()}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div><span className="text-zinc-500">Prob:</span> {(p.probability * 100).toFixed(1)}%</div>
                  <div><span className="text-zinc-500">Conf:</span> {(p.confidence * 100).toFixed(1)}%</div>
                  <div className="col-span-2"><span className="text-zinc-500">Regime:</span> {p.regime}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Tier 03 */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 shadow-sm overflow-hidden flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <Crosshair className="w-5 h-5 text-amber-400" />
            <h2 className="font-medium text-zinc-100">Tier 03: Trade Planner</h2>
          </div>
          <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
            {plans.map((p, i) => (
              <div key={i} className="bg-zinc-950 border border-zinc-800/50 p-3 rounded-lg text-sm">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-mono text-xs text-zinc-500">{p.prediction_id}</span>
                  <span className="text-xs text-amber-400 font-medium">{p.ladder_orders.length} Orders</span>
                </div>
                <div className="space-y-1">
                  {p.ladder_orders.map((o: any, j: number) => (
                    <div key={j} className="flex justify-between text-xs bg-zinc-900 px-2 py-1 rounded">
                      <span className="text-zinc-400">{o.type}</span>
                      <span className="font-mono">{o.price.toFixed(4)}</span>
                      <span className="text-zinc-500">v:{o.volume}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Tier 04 */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 shadow-sm overflow-hidden flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <Server className="w-5 h-5 text-emerald-400" />
            <h2 className="font-medium text-zinc-100">Tier 04: Execution Engine</h2>
          </div>
          <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
            {executions.map((e, i) => (
              <div key={i} className="bg-zinc-950 border border-zinc-800/50 p-3 rounded-lg text-sm flex justify-between items-center">
                <span className="font-mono text-xs text-zinc-500">{e.prediction_id}</span>
                <span className={`font-mono font-medium ${e.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {e.pnl >= 0 ? '+' : ''}{e.pnl.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Tier 05 */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 shadow-sm overflow-hidden flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <ShieldAlert className="w-5 h-5 text-rose-400" />
            <h2 className="font-medium text-zinc-100">Tier 05: Ratchet Exit</h2>
          </div>
          <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
            {exits.map((e, i) => (
              <div key={i} className={`border p-3 rounded-lg text-sm ${e.exit_triggered ? 'bg-rose-500/10 border-rose-500/30' : 'bg-zinc-950 border-zinc-800/50'}`}>
                <div className="flex justify-between items-center mb-2">
                  <span className="font-mono text-xs text-zinc-500">{e.position_id}</span>
                  {e.exit_triggered && <span className="text-xs text-rose-400 font-bold uppercase tracking-wider">Exit Triggered</span>}
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div><span className="text-zinc-500">Current:</span> <span className={e.current_profit >= 0 ? 'text-emerald-400' : 'text-rose-400'}>{e.current_profit.toFixed(2)}</span></div>
                  <div><span className="text-zinc-500">Peak:</span> <span className="text-emerald-400">{e.peak_profit.toFixed(2)}</span></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #3f3f46;
          border-radius: 4px;
        }
      `}</style>
    </div>
  );
}
