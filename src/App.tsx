/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import Digitizer from './components/Digitizer';

export default function App() {
  return (
    <div className="min-h-screen bg-[#F9FAFB] text-slate-900 font-sans p-6 md:p-10 flex flex-col">
      <header className="w-full max-w-4xl mx-auto mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Text Digitizer</h1>
          <p className="text-slate-500 text-sm mt-1">Extract plain text from images and PDFs</p>
        </div>
      </header>
      
      <main className="flex-1 w-full flex flex-col">
        <Digitizer />
      </main>
    </div>
  );
}

