import React, { createContext, useCallback, useContext, useState } from 'react';
import type { GraphNode } from '../data/graph';

interface GraphContextValue {
  /** Node IDs currently highlighted by the live RAG query (empty = normal view) */
  highlightedNodeIds: string[];
  /** Incremented whenever a new query triggers a travelling pulse */
  pulseKey: number;
  /** Whether the user is actively viewing the pinned cinematic Journey section */
  inJourney: boolean;
  /** Continuous 0..1 progress through the Journey scroll scene */
  journeyProgress: number;
  /** Active chapter index (0..7) during Journey */
  activeChapterIndex: number;
  /** Whether the user is scrolled past Hero + Journey (pause WebGL rendering) */
  graphVisible: boolean;
  /** Currently hovered node for subtle tooltip */
  hoveredNode: GraphNode | null;
  setInJourney: (val: boolean) => void;
  setJourneyProgress: (val: number) => void;
  setActiveChapterIndex: (idx: number) => void;
  setGraphVisible: (val: boolean) => void;
  setHoveredNode: (node: GraphNode | null) => void;
  triggerQueryHighlight: (nodeIds: string[]) => void;
  resetGraph: () => void;
}

const GraphContext = createContext<GraphContextValue | undefined>(undefined);

export function GraphProvider({ children }: { children: React.ReactNode }) {
  const [highlightedNodeIds, setHighlightedNodeIds] = useState<string[]>([]);
  const [pulseKey, setPulseKey] = useState(0);
  const [inJourney, setInJourney] = useState(false);
  const [journeyProgress, setJourneyProgress] = useState(0);
  const [activeChapterIndex, setActiveChapterIndex] = useState(0);
  const [graphVisible, setGraphVisible] = useState(true);
  const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);

  const triggerQueryHighlight = useCallback((nodeIds: string[]) => {
    setHighlightedNodeIds(nodeIds);
    setPulseKey((k) => k + 1);
  }, []);

  const resetGraph = useCallback(() => {
    setHighlightedNodeIds([]);
    setHoveredNode(null);
  }, []);

  return (
    <GraphContext.Provider
      value={{
        highlightedNodeIds,
        pulseKey,
        inJourney,
        journeyProgress,
        activeChapterIndex,
        graphVisible,
        hoveredNode,
        setInJourney,
        setJourneyProgress,
        setActiveChapterIndex,
        setGraphVisible,
        setHoveredNode,
        triggerQueryHighlight,
        resetGraph,
      }}
    >
      {children}
    </GraphContext.Provider>
  );
}

export function useGraph() {
  const ctx = useContext(GraphContext);
  if (!ctx) throw new Error('useGraph must be used within GraphProvider');
  return ctx;
}
