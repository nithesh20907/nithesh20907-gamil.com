import { GoogleGenAI, Type } from "@google/genai";
import { Experiment, ExperimentResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function suggestNextExperiment(experiment: Experiment): Promise<Record<string, number>> {
  const history = experiment.results.map(r => ({
    params: r.parameters,
    yield: r.yield,
    metrics: r.metrics
  }));

  const prompt = `
    You are an AI Scientific Research Assistant. 
    Goal: ${experiment.goal}
    
    Current Parameters: ${JSON.stringify(experiment.parameters)}
    Experimental History: ${JSON.stringify(history)}
    
    Based on the history, suggest the next set of parameters to test using Bayesian optimization principles. 
    Focus on exploring areas with high uncertainty or exploiting areas with high yield.
    
    Return the suggested values for each parameter.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: experiment.parameters.reduce((acc, p) => {
          acc[p.name] = { type: Type.NUMBER, description: `Suggested value for ${p.name}` };
          return acc;
        }, {} as any),
        required: experiment.parameters.map(p => p.name)
      }
    }
  });

  return JSON.parse(response.text);
}

export async function analyzeResults(experiment: Experiment): Promise<string> {
  const prompt = `
    Analyze the following experimental data for "${experiment.name}":
    Goal: ${experiment.goal}
    Results: ${JSON.stringify(experiment.results)}
    
    Provide a concise scientific summary of the findings, trends observed, and potential next steps.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
  });

  return response.text;
}
