import React, { useState, useEffect, useRef } from 'react';
import {
  RotateCcw,
  ExternalLink,
  Smartphone,
  Tablet,
  Monitor,
  Terminal,
  Trash2,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  AlertTriangle,
  Info
} from 'lucide-react';

export default function WebPlayground({
  template = 'vanilla', // 'vanilla' | 'react-tailwind'
  files = { html: '', css: '', js: '', appJsx: '', indexCss: '' }
}) {
  const [deviceWidth, setDeviceWidth] = useState('100%'); // '100%' | '768px' | '375px'
  const [consoleLogs, setConsoleLogs] = useState([]);
  const [isConsoleOpen, setIsConsoleOpen] = useState(true);
  const [key, setKey] = useState(0); // For forcing iframe reload

  const iframeRef = useRef(null);

  // Generate iframe srcdoc HTML bundle based on active template
  const generateBundle = () => {
    if (template === 'react-tailwind') {
      // Clean export syntax from App.jsx so Babel can evaluate it inline
      let cleanAppJsx = files.appJsx || '';
      cleanAppJsx = cleanAppJsx.replace(/export\s+default\s+function\s+([A-Za-z0-9_]+)/, 'function $1');
      cleanAppJsx = cleanAppJsx.replace(/export\s+default\s+([A-Za-z0-9_]+);?/, '');
      cleanAppJsx = cleanAppJsx.replace(/import\s+React.*?from\s+['"].*?['"];?/g, '');
      cleanAppJsx = cleanAppJsx.replace(/import\s+{.*?}\s+from\s+['"].*?['"];?/g, '');

      return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>React + Tailwind Preview</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://unpkg.com/react@18/umd/react.development.js" crossorigin></script>
    <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js" crossorigin></script>
    <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
    <style>
      ${files.indexCss || ''}
      body { margin: 0; background-color: #09090b; color: #fafafa; font-family: ui-sans-serif, system-ui, sans-serif; }
    </style>
  </head>
  <body>
    <div id="root"></div>
    <script>
      (function() {
        const levels = ['log', 'warn', 'error', 'info'];
        levels.forEach(level => {
          const original = console[level];
          console[level] = function(...args) {
            try {
              window.parent.postMessage({
                type: 'SYNTHEX_CONSOLE',
                level,
                messages: args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)),
                timestamp: new Date().toISOString()
              }, '*');
            } catch(e) {}
            original.apply(console, args);
          };
        });
        window.onerror = function(msg, url, line) {
          window.parent.postMessage({
            type: 'SYNTHEX_CONSOLE',
            level: 'error',
            messages: [msg + (line ? ' (line ' + line + ')' : '')],
            timestamp: new Date().toISOString()
          }, '*');
        };
      })();
    </script>
    <script type="text/babel" data-presets="react,env">
      try {
        const { useState, useEffect, useRef, useMemo, useCallback } = React;
        ${cleanAppJsx}
        const rootElement = document.getElementById('root');
        if (typeof App !== 'undefined') {
          const root = ReactDOM.createRoot(rootElement);
          root.render(React.createElement(App));
        } else {
          console.error("No default 'App' component found in App.jsx");
        }
      } catch (err) {
        console.error("React Execution Error: " + err.message);
      }
    </script>
  </body>
</html>`;
    }

    // Vanilla HTML, CSS & JavaScript
    return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Web Preview</title>
    <style>
      ${files.css || ''}
    </style>
  </head>
  <body>
    ${files.html || ''}
    <script>
      (function() {
        const levels = ['log', 'warn', 'error', 'info'];
        levels.forEach(level => {
          const original = console[level];
          console[level] = function(...args) {
            try {
              window.parent.postMessage({
                type: 'SYNTHEX_CONSOLE',
                level,
                messages: args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)),
                timestamp: new Date().toISOString()
              }, '*');
            } catch(e) {}
            original.apply(console, args);
          };
        });
        window.onerror = function(msg, url, line) {
          window.parent.postMessage({
            type: 'SYNTHEX_CONSOLE',
            level: 'error',
            messages: [msg + (line ? ' (line ' + line + ')' : '')],
            timestamp: new Date().toISOString()
          }, '*');
        };
      })();
    </script>
    <script>
      try {
        ${files.js || ''}
      } catch (err) {
        console.error("Script Error: " + err.message);
      }
    </script>
  </body>
</html>`;
  };

  // Listen to postMessages emitted from inside the sandboxed iframe console
  useEffect(() => {
    const handleMessage = (event) => {
      if (event.data?.type === 'SYNTHEX_CONSOLE') {
        setConsoleLogs((prev) => [
          ...prev.slice(-100), // Keep last 100 entries
          {
            id: Math.random().toString(36).substring(2, 9),
            level: event.data.level,
            messages: event.data.messages,
            timestamp: event.data.timestamp
          }
        ]);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // Reload iframe
  const handleReload = () => {
    setKey((prev) => prev + 1);
  };

  // Open preview in new browser tab
  const handleOpenNewTab = () => {
    const blob = new Blob([generateBundle()], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  };

  return (
    <div className="w-full h-full bg-zinc-950 border-l border-zinc-800 flex flex-col overflow-hidden select-none">
      {/* Top Preview Chrome Toolbar */}
      <div className="h-10 border-b border-zinc-800 bg-zinc-900/60 px-3 flex items-center justify-between shrink-0">
        {/* Left: Status & Mode */}
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span className="text-xs font-mono font-medium text-zinc-300">Live Preview</span>
          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded border border-zinc-800 bg-zinc-950 text-zinc-400">
            {template === 'react-tailwind' ? 'React + TW' : 'Vanilla Web'}
          </span>
        </div>

        {/* Center: Device Screen Switcher */}
        <div className="hidden sm:flex items-center gap-1 p-0.5 rounded border border-zinc-800 bg-zinc-950">
          <button
            type="button"
            onClick={() => setDeviceWidth('100%')}
            className={`p-1 rounded text-xs transition-colors ${
              deviceWidth === '100%' ? 'bg-zinc-800 text-zinc-50' : 'text-zinc-500 hover:text-zinc-300'
            }`}
            title="Desktop (100%)"
          >
            <Monitor className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDeviceWidth('768px')}
            className={`p-1 rounded text-xs transition-colors ${
              deviceWidth === '768px' ? 'bg-zinc-800 text-zinc-50' : 'text-zinc-500 hover:text-zinc-300'
            }`}
            title="Tablet (768px)"
          >
            <Tablet className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDeviceWidth('375px')}
            className={`p-1 rounded text-xs transition-colors ${
              deviceWidth === '375px' ? 'bg-zinc-800 text-zinc-50' : 'text-zinc-500 hover:text-zinc-300'
            }`}
            title="Mobile (375px)"
          >
            <Smartphone className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleReload}
            className="p-1.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 transition-colors"
            title="Reload Preview"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleOpenNewTab}
            className="p-1.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 transition-colors"
            title="Open preview in new tab"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Sandboxed Live Iframe Canvas */}
      <div className="flex-1 bg-zinc-950/40 p-2 flex items-center justify-center overflow-auto relative">
        <div
          style={{ width: deviceWidth }}
          className="h-full bg-zinc-950 rounded border border-zinc-800/80 shadow-lg overflow-hidden transition-all duration-200"
        >
          <iframe
            key={key}
            ref={iframeRef}
            srcDoc={generateBundle()}
            title="Synthex Web Playground Preview"
            sandbox="allow-scripts allow-modals allow-same-origin"
            className="w-full h-full border-0 bg-zinc-950"
          />
        </div>
      </div>

      {/* Collapsible Browser Console Panel */}
      <div
        className={`border-t border-zinc-800 bg-zinc-950 flex flex-col shrink-0 transition-all duration-200 ${
          isConsoleOpen ? 'h-40 sm:h-44' : 'h-8'
        }`}
      >
        {/* Console Header Bar */}
        <div className="h-8 border-b border-zinc-800/80 bg-zinc-900/70 px-3 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsConsoleOpen((prev) => !prev)}
              className="flex items-center gap-1.5 text-xs font-mono text-zinc-300 font-medium hover:text-zinc-100"
            >
              <Terminal className="w-3 h-3 text-zinc-400" />
              <span>Console</span>
              {consoleLogs.length > 0 && (
                <span className="text-[10px] font-mono px-1 rounded bg-zinc-800 text-zinc-300">
                  {consoleLogs.length}
                </span>
              )}
            </button>
          </div>

          <div className="flex items-center gap-2">
            {consoleLogs.length > 0 && (
              <button
                type="button"
                onClick={() => setConsoleLogs([])}
                className="p-1 rounded text-zinc-500 hover:text-zinc-300 transition-colors"
                title="Clear console"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsConsoleOpen((prev) => !prev)}
              className="p-1 rounded text-zinc-400 hover:text-zinc-100 transition-colors"
            >
              {isConsoleOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Console Logs Stream */}
        {isConsoleOpen && (
          <div className="flex-1 bg-zinc-950 p-2.5 font-mono text-xs overflow-y-auto space-y-1.5 leading-relaxed select-text">
            {consoleLogs.length === 0 ? (
              <div className="h-full flex items-center justify-center text-zinc-600 text-xs italic select-none">
                No console messages recorded.
              </div>
            ) : (
              consoleLogs.map((log) => {
                const isError = log.level === 'error';
                const isWarn = log.level === 'warn';

                return (
                  <div
                    key={log.id}
                    className={`flex items-start gap-2 text-xs py-0.5 border-b border-zinc-900/80 ${
                      isError
                        ? 'text-red-400 bg-red-950/20 px-1 rounded'
                        : isWarn
                        ? 'text-amber-400 bg-amber-950/20 px-1 rounded'
                        : 'text-zinc-300'
                    }`}
                  >
                    <span className="text-[10px] uppercase font-bold shrink-0 opacity-70">
                      [{log.level}]
                    </span>
                    <span className="flex-1 whitespace-pre-wrap break-all">
                      {log.messages.join(' ')}
                    </span>
                    <span className="text-[10px] text-zinc-600 shrink-0">
                      {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
