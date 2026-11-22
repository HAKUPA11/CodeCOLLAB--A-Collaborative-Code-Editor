import React from 'react';
import { Badge } from '../ui/Badge';
import {
  FileCode,
  FileText,
  FileSpreadsheet,
  Globe,
  Terminal,
  Code2,
  Atom,
  Hash
} from 'lucide-react';

export default function FileTabBar({
  mode = 'compiler',
  language = 'python',
  webTemplate = 'vanilla',
  activeFile = 'monaco',
  onSelectFile,
  myRole = 'editor',
  isHost = false
}) {
  // Define available files based on environment mode & template
  let fileTabs = [];

  if (mode === 'compiler') {
    const ext = language === 'python' ? 'py' : language === 'cpp' ? 'cpp' : language === 'java' ? 'java' : 'c';
    const filename = language === 'java' ? 'Main.java' : `main.${ext}`;
    fileTabs = [
      {
        id: 'monaco',
        name: filename,
        lang: language,
        icon: <Terminal className="w-3.5 h-3.5 text-emerald-400" />
      }
    ];
  } else {
    if (webTemplate === 'react-tailwind') {
      fileTabs = [
        {
          id: 'appJsx',
          name: 'App.jsx',
          lang: 'javascript',
          icon: <Atom className="w-3.5 h-3.5 text-cyan-400" />
        },
        {
          id: 'indexCss',
          name: 'index.css',
          lang: 'css',
          icon: <Hash className="w-3.5 h-3.5 text-blue-400" />
        }
      ];
    } else {
      fileTabs = [
        {
          id: 'html',
          name: 'index.html',
          lang: 'html',
          icon: <FileCode className="w-3.5 h-3.5 text-orange-400" />
        },
        {
          id: 'css',
          name: 'style.css',
          lang: 'css',
          icon: <Hash className="w-3.5 h-3.5 text-blue-400" />
        },
        {
          id: 'js',
          name: 'script.js',
          lang: 'javascript',
          icon: <Code2 className="w-3.5 h-3.5 text-yellow-400" />
        }
      ];
    }
  }

  return (
    <div className="h-9 border-b border-zinc-800 bg-zinc-950 px-2 flex items-center justify-between select-none shrink-0 font-mono text-xs">
      {/* File Tabs List */}
      <div className="flex items-center gap-1 h-full overflow-x-auto">
        {fileTabs.map((tab) => {
          const isActive =
            activeFile === tab.id ||
            (mode === 'compiler' && activeFile === 'monaco') ||
            (mode === 'webdev' && !fileTabs.some((t) => t.id === activeFile) && tab.id === fileTabs[0].id);

          return (
            <button
              type="button"
              key={tab.id}
              onClick={() => onSelectFile(tab.id)}
              className={`h-full px-3 flex items-center gap-2 border-r border-zinc-800/80 transition-colors text-xs ${
                isActive
                  ? 'bg-zinc-900/90 text-zinc-50 border-b-2 border-b-zinc-50 font-medium'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/40'
              }`}
            >
              {tab.icon}
              <span>{tab.name}</span>
            </button>
          );
        })}
      </div>

      {/* Role & Mode Status Indicator */}
      <div className="flex items-center gap-2 pr-2">
        <Badge
          variant={myRole === 'host' ? 'accent' : myRole === 'viewer' ? 'warning' : 'outline'}
          className="text-[10px] py-0 px-1.5"
        >
          {myRole.toUpperCase()}
        </Badge>
      </div>
    </div>
  );
}
