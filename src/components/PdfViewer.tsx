import { useEffect, useRef, useState } from 'react';
import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';

GlobalWorkerOptions.workerSrc = workerUrl;

export default function PdfViewer({ url }: { url: string }) {
  return <PdfViewerContent key={url} url={url} />;
}

function PdfViewerContent({ url }: { url: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState('Loading pages...');

  useEffect(() => {
    const container = box.current!;
    let cancelled = false;
    const task = getDocument({ url });

    (async () => {
      const doc = await task.promise;
      for (let n = 1; n <= doc.numPages && !cancelled; n++) {
        const page = await doc.getPage(n);
        const base = page.getViewport({ scale: 1 });
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale: (container.clientWidth / base.width) * ratio });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        canvas.style.cssText = 'display:block;width:100%;margin-bottom:12px;border:1px solid #ddd';
        if (cancelled) return;
        container.appendChild(canvas);
        await page.render({ canvas, viewport }).promise;
      }
      if (!cancelled) setStatus('');
    })().catch((err) => {
      if (!cancelled) setStatus(`Unable to show PDF: ${err.message}`);
    });

    return () => {
      cancelled = true;
      void task.destroy();
      container.replaceChildren();
    };
  }, [url]);

  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      {status && <p>{status}</p>}
      <div ref={box} />
    </div>
  );
}
