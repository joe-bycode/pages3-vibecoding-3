"use client";

import React, { useEffect, useRef } from "react";
import Prism from "prismjs";
import "prismjs/components/prism-markup";
import "prismjs/components/prism-css";
import "prismjs/components/prism-javascript";
import "prismjs/themes/prism-tomorrow.css";
import "./code-viewer.css";

export default function CodeViewer({
  code,
  previewCode,
  showEditor = false,
}: {
  code: string;
  previewCode?: string;
  showEditor?: boolean;
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const lastRenderedRef = useRef<string>("");

  useEffect(() => {
    if (iframeRef.current) {
      const next = previewCode || "";
      if (next === lastRenderedRef.current) return;
      iframeRef.current.srcdoc = next;
      lastRenderedRef.current = next;
    }
  }, [previewCode]);

  useEffect(() => {
    Prism.highlightAll();
  }, [code]);

  return (
    <div className="flex w-full flex-col gap-4 lg:flex-row">
      {showEditor && (
        <div className="w-full lg:w-1/2">
          <div className="flex h-[80vh] w-full flex-col overflow-hidden rounded-lg border border-gray-200 bg-[#2d2d2d] text-gray-100 shadow-sm">
            <div className="flex items-center bg-[#1d1d1d] px-4 py-2 text-xs font-medium text-gray-400">
              index.html
            </div>
            <pre className="flex-1 overflow-auto p-4 text-sm !m-0 !bg-transparent">
              <code className="language-html">{code}</code>
            </pre>
          </div>
        </div>
      )}
      <div className={`w-full ${showEditor ? "lg:w-1/2" : ""}`}>
        <div className="h-[80vh] w-full overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center bg-gray-100 px-4 py-2 text-xs font-medium text-gray-500 border-b border-gray-200">
            Preview
          </div>
          <iframe
            ref={iframeRef}
            className="h-full w-full border-none bg-white"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
            title="Preview"
          />
        </div>
      </div>
    </div>
  );
}
