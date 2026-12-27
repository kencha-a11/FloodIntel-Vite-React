import { useCallback, useState } from 'react';
import { apiRequest } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import { BarangaySitrepForm } from './BarangaySitrepForm';
import { BarangaySitrepArchive } from './BarangaySitrepArchive';
import type {
  AcceptedReportsResponse,
  BdrrmoSitrep,
  Paginated,
} from '../../types/sitrep';

export default function BarangaySitrep({ token }: { token: string }) {
  const [sitrepsPage, setSitrepsPage] = useState(1);
  const [selectedSitrep, setSelectedSitrep] = useState<BdrrmoSitrep | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const sitrepsFetch = useFetch<Paginated<BdrrmoSitrep>>(
    () => apiRequest<Paginated<BdrrmoSitrep>>(`/bdrrmo/sitreps?page=${sitrepsPage}`, {}, token),
    [token, sitrepsPage],
  );
  const acceptedFetch = useFetch<AcceptedReportsResponse>(
    () => apiRequest<AcceptedReportsResponse>('/bdrrmo/reports?status=accepted&page=1', {}, token),
    [token],
  );

  const sitreps = sitrepsFetch.data?.data ?? [];
  const sitrepsTotal = sitrepsFetch.data?.total ?? 0;
  const accepted = acceptedFetch.data?.data ?? [];

  const openSitrep = useCallback(
    (id: number) => {
      setSelectedSitrep(null);
      apiRequest<{ sitrep: BdrrmoSitrep }>(`/bdrrmo/sitreps/${id}`, {}, token)
        .then((r) => setSelectedSitrep(r.sitrep))
        .catch((e: unknown) => setErr((e as Error).message));
    },
    [token],
  );

  const refreshAll = useCallback(() => {
    sitrepsFetch.refetch();
    acceptedFetch.refetch();
  }, [sitrepsFetch, acceptedFetch]);

  return (
    <section className="page-content">
      <div className="generator">
        <div className="generator-intro">
          <div>
            <span className="card-kicker">BDRRMO WORKSPACE</span>
            <h2>Barangay SitReps</h2>
            <p>Bundle accepted field reports into a barangay Situation Report for MDRRMO review.</p>
          </div>
          <div className="generator-count">
            <strong>{accepted.length}</strong>
            <span>accepted reports</span>
          </div>
        </div>

        {(err || sitrepsFetch.error || acceptedFetch.error) && (
          <div className="error-message archive-error">
            {err || sitrepsFetch.error || acceptedFetch.error}
          </div>
        )}
        {msg && <div className="success-message generator-message">{msg}</div>}

        <BarangaySitrepForm
          token={token}
          accepted={accepted}
          acceptedLoading={acceptedFetch.loading}
          onSubmitted={(_sitrep, message) => {
            setMsg(message);
            refreshAll();
          }}
          onError={(m) => setErr(m)}
        />

        <BarangaySitrepArchive
          sitreps={sitreps}
          sitrepsTotal={sitrepsTotal}
          sitrepsPage={sitrepsPage}
          onPageChange={setSitrepsPage}
          onRefresh={() => sitrepsFetch.refetch()}
          selected={selectedSitrep}
          onSelect={openSitrep}
          onClose={() => setSelectedSitrep(null)}
        />
      </div>
    </section>
  );
}
