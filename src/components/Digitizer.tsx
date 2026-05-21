import React, { useState, useRef, ChangeEvent, DragEvent } from 'react';
import { UploadCloud, FileText, Image as ImageIcon, Loader2, Copy, Check, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function Digitizer() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [extractedText, setExtractedText] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processSelectedFile(e.target.files[0]);
    }
  };

  const processSelectedFile = (selectedFile: File) => {
    setError(null);
    setExtractedText('');
    
    if (selectedFile.type.startsWith('image/') || selectedFile.type === 'application/pdf') {
       if (selectedFile.size > 10 * 1024 * 1024) {
         setError('File is too large. Please upload a file smaller than 10MB.');
         return;
       }
       setFile(selectedFile);
       if (selectedFile.type.startsWith('image/')) {
         setPreviewUrl(URL.createObjectURL(selectedFile));
       } else {
         setPreviewUrl(null);
       }
    } else {
      setError('Unsupported file type. Please select an image or PDF.');
      setFile(null);
      setPreviewUrl(null);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processSelectedFile(e.dataTransfer.files[0]);
    }
  };

  const handleProcess = async () => {
    if (!file) return;

    setIsProcessing(true);
    setError(null);
    setExtractedText('');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/digitize', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `Server error: ${response.status}`);
      }

      const data = await response.json();
      setExtractedText(data.text);
    } catch (err: any) {
      setError(err.message || 'An error occurred while processing the file.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(extractedText);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const reset = () => {
    setFile(null);
    setPreviewUrl(null);
    setExtractedText('');
    setError(null);
    if (fileInputRef.current) {
        fileInputRef.current.value = '';
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-8 h-[calc(100vh-140px)] flex flex-col pt-12">
      {!file && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`flex-1 border-2 border-dashed rounded-3xl mt-8 flex flex-col items-center justify-center p-12 text-center transition-colors ${isDragOver ? 'border-sky-500 bg-sky-50' : 'border-slate-200 hover:border-slate-300 bg-white'}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6 text-slate-400 group-hover:text-sky-500 shadow-sm border border-slate-100">
            <UploadCloud size={32} />
          </div>
          <h2 className="text-2xl font-semibold text-slate-800 tracking-tight">Upload document</h2>
          <p className="text-slate-500 mt-2 max-w-sm leading-relaxed">
            Drag and drop a photo or PDF here, or click to browse. We'll extract the text for you.
          </p>
          <div className="mt-8 flex items-center space-x-2 text-xs font-medium text-slate-400">
            <span className="flex items-center"><ImageIcon size={14} className="mr-1"/> JPG, PNG</span>
            <span>&bull;</span>
            <span className="flex items-center"><FileText size={14} className="mr-1"/> PDF</span>
          </div>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/*,application/pdf"
            className="hidden"
          />
        </motion.div>
      )}

      {error && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
          className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl flex items-start text-sm"
        >
          <Info className="w-5 h-5 text-red-500 mr-3 shrink-0" />
          <p>{error}</p>
        </motion.div>
      )}

      {file && (
        <div className="flex flex-col md:flex-row gap-6 flex-1 min-h-0">
          {/* Left panel: File preview */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
            className="w-full md:w-1/2 flex flex-col bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm"
          >
            <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
              <div className="flex items-center min-w-0">
                 {file.type.startsWith('image/') ? (
                    <ImageIcon className="w-5 h-5 text-slate-400 mr-2 shrink-0" />
                 ) : (
                    <FileText className="w-5 h-5 text-slate-400 mr-2 shrink-0" />
                 )}
                 <span className="text-sm font-medium text-slate-700 truncate">{file.name}</span>
                 <span className="text-xs text-slate-400 ml-2 shrink-0">{(file.size / 1024 / 1024).toFixed(2)} MB</span>
              </div>
              <button 
                onClick={reset}
                className="text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors px-3 py-1.5 rounded-full hover:bg-slate-100"
              >
                Change
              </button>
            </div>
            
            <div className="flex-1 bg-slate-100/50 p-6 flex flex-col items-center justify-center min-h-[300px] overflow-hidden relative">
              {previewUrl ? (
                <img src={previewUrl} alt="Preview" className="max-w-full max-h-full object-contain rounded-lg shadow-sm border border-slate-200" />
              ) : (
                <div className="flex flex-col items-center justify-center text-slate-400">
                  <FileText size={64} className="mb-4 opacity-50" />
                  <p className="font-medium text-slate-500">PDF Document</p>
                  <p className="text-xs text-slate-400 mt-1">Preview not available</p>
                </div>
              )}
            </div>
            
            <div className="p-5 border-t border-slate-100">
               <button
                  onClick={handleProcess}
                  disabled={isProcessing}
                  className="w-full py-3.5 px-4 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-white rounded-xl font-medium tracking-wide text-sm transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Digitizing text...
                    </>
                  ) : (
                    <>Extract text</>
                  )}
                </button>
            </div>
          </motion.div>

          {/* Right panel: Results */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
            className="w-full md:w-1/2 flex flex-col bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm relative min-h-[400px]"
          >
             <div className="p-4 flex items-center justify-between border-b border-slate-100 bg-slate-50/50 z-10">
                <h3 className="font-medium text-slate-700 text-sm">Extracted Text</h3>
                <AnimatePresence>
                   {extractedText && (
                      <motion.button
                         initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                         onClick={handleCopy}
                         className="flex items-center space-x-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 transition-colors px-3 py-1.5 rounded-full shadow-sm"
                      >
                         {isCopied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                         <span>{isCopied ? 'Copied' : 'Copy'}</span>
                      </motion.button>
                   )}
                </AnimatePresence>
             </div>
             
             <div className="flex-1 overflow-y-auto w-full relative">
                {isProcessing ? (
                  <div className="absolute inset-0 flex items-center justify-center bg-white/50 backdrop-blur-sm z-10">
                      <div className="flex flex-col items-center text-slate-400">
                        <Loader2 size={32} className="animate-spin mb-4" />
                        <span className="text-sm font-medium animate-pulse">Reading document...</span>
                      </div>
                  </div>
                ) : extractedText ? (
                  <div className="p-6 font-mono text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">
                    {extractedText}
                  </div>
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center p-8 text-center text-slate-400/60">
                    <p className="text-sm">Click "Extract text" to process the uploaded file.</p>
                  </div>
                )}
             </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
