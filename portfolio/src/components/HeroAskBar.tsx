import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CornerDownLeft, RotateCcw, Search } from 'lucide-react';
import { suggestedQuestions } from '../data/knowledge';
import { retrieveAnswer, type RetrievalResult } from '../utils/retrieval';
import { useGraph } from '../context/GraphContext';

export function HeroAskBar() {
  const { triggerQueryHighlight, resetGraph, highlightedNodeIds } = useGraph();
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<RetrievalResult | null>(null);
  const [typedText, setTypedText] = useState('');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  const runSearch = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    setQuery(trimmed);

    const res = retrieveAnswer(trimmed);
    setResult(res);

    if (res.matched) {
      triggerQueryHighlight(res.nodeIds);
    } else {
      resetGraph();
    }

    if (timerRef.current) window.clearInterval(timerRef.current);

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setTypedText(res.answer);
      return;
    }

    setTypedText('');
    let i = 0;
    const step = 2;
    timerRef.current = window.setInterval(() => {
      i += step;
      if (i >= res.answer.length) {
        setTypedText(res.answer);
        if (timerRef.current) window.clearInterval(timerRef.current);
      } else {
        setTypedText(res.answer.slice(0, i));
      }
    }, 16);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(query);
  };

  const handleReset = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    setQuery('');
    setResult(null);
    setTypedText('');
    resetGraph();
  };

  return (
    <div className="space-y-3">
      <form
        onSubmit={handleSubmit}
        className="card flex items-center gap-2 p-2 pl-4 !shadow-none focus-within:border-accent"
      >
        <Search className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
        <label htmlFor="hero-ask-input" className="sr-only">
          Ask anything about my work
        </label>
        <input
          id="hero-ask-input"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ask anything about my work…"
          className="w-full min-w-0 bg-transparent text-body text-textc placeholder:text-muted focus:outline-none"
        />
        {(result || highlightedNodeIds.length > 0) && (
          <button
            type="button"
            onClick={handleReset}
            aria-label="Clear the answer"
            className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-borderc bg-surface px-3 text-small font-medium text-muted hover:border-accent/50 hover:text-textc"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        )}
        <button
          type="submit"
          aria-label="Ask"
          className="btn-primary inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors"
        >
          <CornerDownLeft className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>

      {/* 3 suggestion chips */}
      <div className="flex flex-wrap gap-2">
        {suggestedQuestions.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => runSearch(q)}
            className="min-h-[40px] rounded-full border border-borderc bg-bg-elevated px-4 py-1.5 text-small text-textc transition-colors hover:border-accent/55 hover:text-textc"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Live answer panel */}
      {result && (
        <div
          role="region"
          aria-live="polite"
          aria-label="Retrieved portfolio answer"
          className="card space-y-3 p-5 !shadow-none"
        >
          <p className="text-body text-textc min-h-[1.25rem]">
            {typedText}
            {typedText.length < result.answer.length && (
              <span
                aria-hidden="true"
                className="ml-1 inline-block h-[0.95em] w-[2px] bg-accent align-middle animate-cursor-blink"
              />
            )}
          </p>

          {result.matched && result.chunks.length > 0 && (
            <>

              {/* Plain HTML results list — source of truth for accessibility */}
              <ul className="space-y-2 border-t border-borderc pt-2.5" aria-label="Matched portfolio results">
                {result.chunks.map((chunk) => {
                  const snippet = chunk.text.length > 96 ? `${chunk.text.slice(0, 96).trim()}…` : chunk.text;
                  const linkClass =
                    'group flex flex-col gap-0.5 rounded-xl border border-borderc bg-surface px-4 py-3 transition-colors hover:border-accent/50';
                  const inner = (
                    <>
                      <span className="text-[15px] font-semibold text-textc group-hover:text-accent">
                        {chunk.title}
                      </span>
                      <span className="text-small text-muted">{snippet}</span>
                    </>
                  );
                  return (
                    <li key={`list-${chunk.id}`}>
                      {chunk.href?.startsWith('/projects/') ? (
                        <Link to={chunk.href} className={linkClass}>
                          {inner}
                        </Link>
                      ) : (
                        <a href={chunk.href ?? '#journey'} className={linkClass}>
                          {inner}
                        </a>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}

          <p className="text-small text-muted">
            Retrieval runs live in your browser over my portfolio content.
          </p>
        </div>
      )}
    </div>
  );
}
