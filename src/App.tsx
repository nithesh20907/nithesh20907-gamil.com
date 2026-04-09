import React, { useState, useEffect, useRef } from 'react';
import { 
  Beaker, 
  Play, 
  RotateCcw, 
  Settings2, 
  Activity, 
  BrainCircuit, 
  History, 
  ChevronRight,
  FlaskConical,
  Zap,
  TrendingUp,
  AlertCircle
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { Experiment, ExperimentResult, AgentState } from './types';
import { suggestNextExperiment, analyzeResults } from './services/geminiService';
import { cn } from './lib/utils';
import { Toaster, toast } from 'sonner';

const INITIAL_EXPERIMENT: Experiment = {
  id: 'exp-001',
  name: 'Catalytic Yield Optimization',
  description: 'Optimizing temperature and pressure for maximum chemical yield.',
  goal: 'Maximize yield while maintaining stability > 80%',
  status: 'idle',
  parameters: [
    { name: 'temperature', min: 50, max: 250, current: 150, unit: '°C' },
    { name: 'pressure', min: 10, max: 100, current: 50, unit: 'bar' },
  ],
  results: []
};

export default function App() {
  const [experiment, setExperiment] = useState<Experiment>(INITIAL_EXPERIMENT);
  const [agentState, setAgentState] = useState<AgentState>({
    isThinking: false,
    thoughtLog: ['System initialized. Ready for experimentation.'],
    nextSuggestedParams: null
  });
  const [analysis, setAnalysis] = useState<string>('');
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [agentState.thoughtLog]);

  const addLog = (msg: string) => {
    setAgentState(prev => ({
      ...prev,
      thoughtLog: [...prev.thoughtLog, `[${new Date().toLocaleTimeString()}] ${msg}`]
    }));
  };

  const runSimulation = async (params: Record<string, number>) => {
    setExperiment(prev => ({ ...prev, status: 'running' }));
    addLog(`Running simulation with params: ${JSON.stringify(params)}...`);

    try {
      const response = await fetch('/api/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ parameters: params })
      });
      const result = await response.json();

      if (result.success) {
        const newResult: ExperimentResult = {
          ...result.data,
          parameters: params
        };
        
        setExperiment(prev => ({
          ...prev,
          status: 'idle',
          results: [...prev.results, newResult]
        }));
        
        addLog(`Simulation complete. Yield: ${newResult.yield.toFixed(2)}%`);
        
        if (experiment.results.length + 1 >= 3) {
          handleAgentRefinement([...experiment.results, newResult]);
        }
      }
    } catch (error) {
      toast.error('Simulation failed');
      setExperiment(prev => ({ ...prev, status: 'idle' }));
    }
  };

  const handleAgentRefinement = async (results: ExperimentResult[]) => {
    setAgentState(prev => ({ ...prev, isThinking: true }));
    addLog('Agent analyzing results and optimizing parameters...');
    
    try {
      const currentExp = { ...experiment, results };
      const [nextParams, summary] = await Promise.all([
        suggestNextExperiment(currentExp),
        analyzeResults(currentExp)
      ]);
      
      setAgentState(prev => ({
        ...prev,
        isThinking: false,
        nextSuggestedParams: nextParams
      }));
      setAnalysis(summary);
      addLog('Optimization complete. Next parameters suggested.');
    } catch (error) {
      setAgentState(prev => ({ ...prev, isThinking: false }));
      addLog('Agent optimization failed. Manual override required.');
    }
  };

  const applySuggestedParams = () => {
    if (!agentState.nextSuggestedParams) return;
    
    setExperiment(prev => ({
      ...prev,
      parameters: prev.parameters.map(p => ({
        ...p,
        current: agentState.nextSuggestedParams![p.name] ?? p.current
      }))
    }));
    setAgentState(prev => ({ ...prev, nextSuggestedParams: null }));
    addLog('Applied suggested parameters.');
  };

  const resetExperiment = () => {
    setExperiment(INITIAL_EXPERIMENT);
    setAnalysis('');
    setAgentState({
      isThinking: false,
      thoughtLog: ['Experiment reset.'],
      nextSuggestedParams: null
    });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Toaster position="top-right" theme="dark" />
      
      {/* Header */}
      <header className="h-16 border-bottom border-border flex items-center px-6 justify-between bg-card/50 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-accent rounded-lg flex items-center justify-center shadow-lg shadow-accent/20">
            <FlaskConical className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="font-serif text-xl font-black tracking-tight italic">AETHERIS</h1>
            <p className="text-[10px] uppercase tracking-[0.2em] text-muted font-mono">Autonomous Research Agent</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-3 py-1 bg-success/10 border border-success/20 rounded-full">
            <div className="w-2 h-2 bg-success rounded-full animate-pulse" />
            <span className="text-[10px] font-mono text-success uppercase">System Online</span>
          </div>
          <button 
            onClick={resetExperiment}
            className="p-2 hover:bg-white/5 rounded-full transition-colors"
          >
            <RotateCcw className="w-5 h-5 text-muted" />
          </button>
        </div>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 p-6">
        {/* Left Column: Config & Controls */}
        <div className="lg:col-span-4 space-y-6">
          <section className="glass-panel p-6 space-y-6">
            <div className="flex items-center gap-2 mb-4">
              <Settings2 className="w-5 h-5 text-accent" />
              <h2 className="font-semibold">Experiment Configuration</h2>
            </div>
            
            <div className="space-y-6">
              {experiment.parameters.map((param) => (
                <div key={param.name} className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <label className="capitalize text-muted font-mono text-xs">{param.name}</label>
                    <span className="font-mono text-accent">{param.current.toFixed(1)}{param.unit}</span>
                  </div>
                  <input 
                    type="range"
                    min={param.min}
                    max={param.max}
                    step={0.1}
                    value={param.current}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setExperiment(prev => ({
                        ...prev,
                        parameters: prev.parameters.map(p => p.name === param.name ? { ...p, current: val } : p)
                      }))
                    }}
                    className="w-full h-1.5 bg-border rounded-lg appearance-none cursor-pointer accent-accent"
                  />
                  <div className="flex justify-between text-[10px] text-muted font-mono">
                    <span>{param.min}{param.unit}</span>
                    <span>{param.max}{param.unit}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-4 space-y-3">
              <button 
                onClick={() => runSimulation(experiment.parameters.reduce((acc, p) => ({ ...acc, [p.name]: p.current }), {}))}
                disabled={experiment.status === 'running'}
                className="w-full tech-button-primary justify-center h-12"
              >
                {experiment.status === 'running' ? (
                  <>
                    <Activity className="w-5 h-5 animate-spin" />
                    Simulating...
                  </>
                ) : (
                  <>
                    <Play className="w-5 h-5" />
                    Run Simulation
                  </>
                )}
              </button>
              
              {agentState.nextSuggestedParams && (
                <motion.button 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  onClick={applySuggestedParams}
                  className="w-full tech-button-outline justify-center border-accent/50 text-accent hover:bg-accent/10"
                >
                  <Zap className="w-4 h-4" />
                  Apply AI Suggestions
                </motion.button>
              )}
            </div>
          </section>

          <section className="glass-panel p-6 flex-1 flex flex-col min-h-[300px]">
            <div className="flex items-center gap-2 mb-4">
              <BrainCircuit className="w-5 h-5 text-purple-400" />
              <h2 className="font-semibold">Agent Thought Log</h2>
            </div>
            <div className="flex-1 bg-black/30 rounded-lg p-4 font-mono text-[11px] overflow-y-auto max-h-[400px] space-y-2 border border-white/5">
              {agentState.thoughtLog.map((log, i) => (
                <div key={i} className="text-slate-400 border-l-2 border-accent/30 pl-3 py-1">
                  {log}
                </div>
              ))}
              {agentState.isThinking && (
                <div className="flex items-center gap-2 text-accent animate-pulse">
                  <ChevronRight className="w-3 h-3" />
                  <span>Agent is processing data...</span>
                </div>
              )}
              <div ref={logEndRef} />
            </div>
          </section>
        </div>

        {/* Right Column: Visualization & Analysis */}
        <div className="lg:col-span-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="glass-panel p-4 flex flex-col items-center justify-center text-center">
              <TrendingUp className="w-5 h-5 text-success mb-2" />
              <span className="text-[10px] uppercase text-muted font-mono">Max Yield</span>
              <span className="text-2xl font-bold">
                {experiment.results.length > 0 
                  ? Math.max(...experiment.results.map(r => r.yield)).toFixed(2) 
                  : '0.00'}%
              </span>
            </div>
            <div className="glass-panel p-4 flex flex-col items-center justify-center text-center">
              <History className="w-5 h-5 text-accent mb-2" />
              <span className="text-[10px] uppercase text-muted font-mono">Simulations</span>
              <span className="text-2xl font-bold">{experiment.results.length}</span>
            </div>
            <div className="glass-panel p-4 flex flex-col items-center justify-center text-center">
              <AlertCircle className="w-5 h-5 text-warning mb-2" />
              <span className="text-[10px] uppercase text-muted font-mono">Avg Stability</span>
              <span className="text-2xl font-bold">
                {experiment.results.length > 0 
                  ? (experiment.results.reduce((acc, r) => acc + r.metrics.stability, 0) / experiment.results.length).toFixed(1)
                  : '0.0'}%
              </span>
            </div>
          </div>

          <section className="glass-panel p-6 h-[400px]">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-accent" />
                <h2 className="font-semibold">Performance Analytics</h2>
              </div>
              <div className="flex gap-4 text-[10px] font-mono">
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 bg-accent rounded-full" />
                  <span>Yield</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 bg-success rounded-full" />
                  <span>Stability</span>
                </div>
              </div>
            </div>
            
            <div className="h-full pb-12">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={experiment.results}>
                  <defs>
                    <linearGradient id="colorYield" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorStability" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2D333D" vertical={false} />
                  <XAxis 
                    dataKey="timestamp" 
                    hide 
                  />
                  <YAxis 
                    stroke="#94A3B8" 
                    fontSize={10} 
                    tickLine={false} 
                    axisLine={false}
                    unit="%"
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1A1D23', border: '1px solid #2D333D', borderRadius: '8px' }}
                    itemStyle={{ fontSize: '12px' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="yield" 
                    stroke="#3B82F6" 
                    fillOpacity={1} 
                    fill="url(#colorYield)" 
                    strokeWidth={2}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="metrics.stability" 
                    stroke="#10B981" 
                    fillOpacity={1} 
                    fill="url(#colorStability)" 
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="glass-panel p-6">
            <div className="flex items-center gap-2 mb-4">
              <Beaker className="w-5 h-5 text-accent" />
              <h2 className="font-semibold">Scientific Analysis</h2>
            </div>
            <div className="prose prose-invert max-w-none">
              {analysis ? (
                <div className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap font-mono bg-white/5 p-4 rounded-lg border border-white/5">
                  {analysis}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-muted">
                  <FlaskConical className="w-12 h-12 opacity-20 mb-4" />
                  <p className="text-sm">Run at least 3 simulations to generate AI analysis.</p>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
