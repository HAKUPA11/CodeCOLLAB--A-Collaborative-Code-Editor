const mongoose = require('mongoose');

const DEFAULT_PYTHON_CODE = `# Real-Time Collaborative Python 3
def greet(name: str) -> str:
    return f"Hello, {name}! Real-time execution ready."

if __name__ == "__main__":
    print(greet("Developer"))
`;

const DEFAULT_JAVA_CODE = `// Real-Time Collaborative Java
public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, World! Java execution ready.");
    }
}
`;

const DEFAULT_C_CODE = `// Real-Time Collaborative C
#include <stdio.h>

int main() {
    printf("Hello, World! C execution ready.\\n");
    return 0;
}
`;

const DEFAULT_CPP_CODE = `// Real-Time Collaborative C++
#include <iostream>

int main() {
    std::cout << "Hello, World! C++ execution ready." << std::endl;
    return 0;
}
`;

const DEFAULT_WEB_FILES = {
  html: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Web Playground</title>
    <link rel="stylesheet" href="style.css" />
  </head>
  <body>
    <div class="container">
      <div class="card">
        <h1>Collaborative Playground</h1>
        <p>Edit HTML, CSS, and JS with your team in real-time.</p>
        <button id="counter-btn">Clicks: <span id="count">0</span></button>
      </div>
    </div>
    <script src="script.js"></script>
  </body>
</html>`,
  css: `* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  background-color: #09090b;
  color: #fafafa;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
}

.container {
  padding: 2rem;
}

.card {
  background: #18181b;
  border: 1px solid #27272a;
  border-radius: 0.75rem;
  padding: 2rem;
  max-width: 480px;
  text-align: center;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
}

h1 {
  font-size: 1.5rem;
  font-weight: 600;
  margin-bottom: 0.5rem;
}

p {
  color: #a1a1aa;
  font-size: 0.875rem;
  margin-bottom: 1.5rem;
}

button {
  background: #fafafa;
  color: #09090b;
  border: none;
  padding: 0.5rem 1.25rem;
  font-weight: 500;
  border-radius: 0.375rem;
  cursor: pointer;
  transition: background 0.2s;
}

button:hover {
  background: #e4e4e7;
}
`,
  js: `let count = 0;
const btn = document.getElementById('counter-btn');
const countDisplay = document.getElementById('count');

if (btn && countDisplay) {
  btn.addEventListener('click', () => {
    count++;
    countDisplay.textContent = count;
    console.log('Button clicked! Total clicks:', count);
  });
}
console.log('Collaborative Playground JS Initialized');
`,
  appJsx: `import React, { useState } from 'react';

export default function App() {
  const [count, setCount] = useState(0);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 flex items-center justify-center p-6">
      <div className="w-full max-w-md p-6 bg-zinc-900 border border-zinc-800 rounded-xl text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium border border-zinc-800 bg-zinc-950 text-emerald-400">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
          Live React + Tailwind
        </div>
        <h1 className="text-xl font-semibold tracking-tight">Real-time Web Playground</h1>
        <p className="text-xs text-zinc-400">
          State and code updates synchronized live across all active participants.
        </p>
        <button
          onClick={() => setCount((c) => c + 1)}
          className="h-9 px-4 rounded-md bg-zinc-50 text-zinc-950 hover:bg-zinc-200 font-medium text-sm transition-colors"
        >
          Count is {count}
        </button>
      </div>
    </div>
  );
}
`,
  indexCss: `@tailwind base;
@tailwind components;
@tailwind utilities;

body {
  margin: 0;
  background-color: #09090b;
  color: #fafafa;
  font-family: ui-sans-serif, system-ui, sans-serif;
}
`
};

const chatMessageSchema = new mongoose.Schema(
  {
    senderName: {
      type: String,
      required: true
    },
    senderId: {
      type: String,
      default: ''
    },
    avatarColor: {
      type: String,
      default: '#3b82f6'
    },
    message: {
      type: String,
      required: true,
      maxlength: 1000
    },
    timestamp: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

const roomSchema = new mongoose.Schema(
  {
    roomId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
      uppercase: true,
      minlength: 6,
      maxlength: 6
    },
    name: {
      type: String,
      required: [true, 'Please provide a room name'],
      trim: true,
      maxlength: 100,
      default: 'Collaborative Workspace'
    },
    hostId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null // Nullable for anonymous/guest hosts
    },
    hostGuestName: {
      type: String,
      default: null
    },
    mode: {
      type: String,
      enum: ['compiler', 'webdev'],
      default: 'compiler'
    },
    language: {
      type: String,
      enum: ['python', 'java', 'c', 'cpp'],
      default: 'python'
    },
    compilerCode: {
      type: String,
      default: DEFAULT_PYTHON_CODE
    },
    webTemplate: {
      type: String,
      enum: ['vanilla', 'react-tailwind'],
      default: 'vanilla'
    },
    webFiles: {
      html: { type: String, default: DEFAULT_WEB_FILES.html },
      css: { type: String, default: DEFAULT_WEB_FILES.css },
      js: { type: String, default: DEFAULT_WEB_FILES.js },
      appJsx: { type: String, default: DEFAULT_WEB_FILES.appJsx },
      indexCss: { type: String, default: DEFAULT_WEB_FILES.indexCss }
    },
    chatHistory: [chatMessageSchema],
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ]
  },
  {
    timestamps: true
  }
);

const Room = mongoose.model('Room', roomSchema);

module.exports = {
  Room,
  DEFAULT_PYTHON_CODE,
  DEFAULT_JAVA_CODE,
  DEFAULT_C_CODE,
  DEFAULT_CPP_CODE,
  DEFAULT_WEB_FILES
};
