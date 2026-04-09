export interface ExperimentParameter {
  name: string;
  min: number;
  max: number;
  current: number;
  unit: string;
}

export interface ExperimentResult {
  yield: number;
  timestamp: string;
  metrics: {
    stability: number;
    purity: number;
  };
  parameters: Record<string, number>;
}

export interface Experiment {
  id: string;
  name: string;
  description: string;
  parameters: ExperimentParameter[];
  results: ExperimentResult[];
  status: 'idle' | 'running' | 'completed' | 'failed';
  goal: string;
}

export interface AgentState {
  isThinking: boolean;
  thoughtLog: string[];
  nextSuggestedParams: Record<string, number> | null;
}
