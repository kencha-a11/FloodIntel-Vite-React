import { LoaderCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import 'mapbox-gl/dist/mapbox-gl.css';
import { apiRequest } from '../lib/api';
import { startMap } from '../map/mapScript.js';
import markup from '../map/mapView.html?raw';

interface MapData {
  token: string | null;
  points: { barangay: string | null }[];
  barangays: string[];
}

export default function FloodMap({ token }: { token: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<MapData>();
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    apiRequest<MapData>('/mdrrmo/map-points', {}, token)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    const node = host.current;
    if (!node || !data) return;
    node.innerHTML = markup;
    const select = node.querySelector('select');
    data.barangays.forEach((b) => select?.add(new Option(b, b)));
    if (data.points.some((p) => !p.barangay)) {
      select?.add(new Option('Unspecified Barangay', '__unspecified'));
    }
    const stop = startMap(data);
    return () => {
      stop?.();
      node.innerHTML = '';
    };
  }, [data]);

  if (error) return <div className="error-message" role="alert">{error}</div>;
  return (
    <>
      {!data && <p><LoaderCircle size={20} className="fi-spin" aria-label="Loading" /></p>}
      <div ref={host} style={{ display: 'contents' }} />
    </>
  );
}