import { useCallback, useEffect, useState } from 'react';
import { adminApi, type QualityClip, type QualityResult, type QualityTranscription } from '../api';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { DataTable, type Column } from '../ui/DataTable';
import { useToast } from '../ui/Toast';

type Tab = 'all' | 'clips' | 'transcriptions';

const statusTone = (s: string) => {
  if (s === 'validated' || s === 'approved') return 'green' as const;
  if (s === 'rejected' || s === 'failed') return 'red' as const;
  if (s === 'disputed') return 'amber' as const;
  return 'neutral' as const;
};

export function QualityQueue() {
  const [tab, setTab] = useState<Tab>('all');
  const [statusFilter, setStatusFilter] = useState('');
  const [langFilter, setLangFilter] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<QualityResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const { push } = useToast();

  const load = useCallback(() => {
    void adminApi.quality({
      type: tab,
      status: statusFilter || undefined,
      language: langFilter || undefined,
      page,
      limit: 50,
    })
      .then(setResult)
      .catch((e) => setError((e as Error).message));
  }, [tab, statusFilter, langFilter, page]);

  useEffect(() => { load(); }, [load]);

  const listen = async (id: string) => {
    setPlayingId(id);
    try {
      const url = await adminApi.fetchClipAudio(id);
      new Audio(url).play();
    } catch (e) {
      push((e as Error).message, 'error');
    } finally {
      setPlayingId(null);
    }
  };

  const clipCols: Column<QualityClip>[] = [
    { key: 'id', label: 'Clip', render: (c) => <code>{c.id.slice(0, 8)}</code> },
    { key: 'status', label: 'Statut', render: (c) => <Badge tone={statusTone(c.status)}>{c.status}</Badge> },
    {
      key: 'audioQuality',
      label: 'Qualité',
      render: (c) => <Badge tone={c.audioQuality === 'F' ? 'red' : c.audioQuality === 'A' ? 'green' : 'blue'}>{c.audioQuality ?? '—'}</Badge>,
    },
    {
      key: 'lang',
      label: 'Langue',
      render: (c) => `${c.language ?? '—'} / ${c.dialect ?? '—'}`,
    },
    { key: 'rejectionCount', label: 'Rejets', render: (c) => <span className="mono">{c.rejectionCount}</span> },
    {
      key: 'votes',
      label: 'Votes',
      render: (c) => <span className="mono" style={{ fontSize: 12 }}>{c.votes.correct}✓ {c.votes.problem}✗ {c.votes.unsure}? ({c.votes.total})</span>,
    },
    {
      key: 'createdAt',
      label: 'Date',
      render: (c) => <span className="mono" style={{ fontSize: 12 }}>{new Date(c.createdAt).toLocaleDateString('fr-FR')}</span>,
    },
    {
      key: 'listen',
      label: 'Audio',
      render: (c) => !c.audioPurged && (
        <Button variant="outline" loading={playingId === c.id} onClick={() => listen(c.id)}>
          ▶
        </Button>
      ),
    },
  ];

  const trCols: Column<QualityTranscription>[] = [
    { key: 'id', label: 'Transcription', render: (t) => <code>{t.id.slice(0, 8)}</code> },
    { key: 'status', label: 'Statut', render: (t) => <Badge tone={statusTone(t.status)}>{t.status}</Badge> },
    {
      key: 'tier',
      label: 'Tier',
      render: (t) => t.tier ? <Badge tone={t.tier === 'gold' ? 'green' : t.tier === 'silver' ? 'blue' : 'neutral'}>{t.tier}</Badge> : '—',
    },
    {
      key: 'lang',
      label: 'Langue',
      render: (t) => `${t.language ?? '—'} / ${t.dialect ?? '—'}`,
    },
    {
      key: 'text',
      label: 'Texte',
      render: (t) => (
        <span style={{ maxWidth: 200, display: 'inline-block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {t.text}
        </span>
      ),
    },
    { key: 'rejectionCount', label: 'Rejets', render: (t) => <span className="mono">{t.rejectionCount}</span> },
    {
      key: 'votes',
      label: 'Votes',
      render: (t) => <span className="mono" style={{ fontSize: 12 }}>{t.votes.correct}✓ {t.votes.problem}✗ ({t.votes.total})</span>,
    },
  ];

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <h1 style={{ fontSize: 22, margin: 0 }}>Qualité</h1>
      <p style={{ margin: 0, color: 'var(--text-sec)', fontSize: 14 }}>
        Modération unifiée : clips audio et transcriptions, avec filtres par type, statut et langue.
      </p>
      {error && <p style={{ color: 'var(--red)' }}>{error}</p>}

      {/* Onglets + filtres */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <Button variant={tab === 'all' ? 'primary' : 'outline'} onClick={() => { setTab('all'); setPage(1); }}>
          Tous
        </Button>
        <Button variant={tab === 'clips' ? 'primary' : 'outline'} onClick={() => { setTab('clips'); setPage(1); }}>
          Clips
        </Button>
        <Button variant={tab === 'transcriptions' ? 'primary' : 'outline'} onClick={() => { setTab('transcriptions'); setPage(1); }}>
          Transcriptions
        </Button>
        <span style={{ width: 1, height: 24, background: 'var(--border)', margin: '0 4px' }} />
        <input
          placeholder="Statut…"
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          style={{ width: 120, padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-hi)', color: 'var(--text)', fontSize: 13 }}
        />
        <input
          placeholder="Langue…"
          value={langFilter}
          onChange={(e) => { setLangFilter(e.target.value); setPage(1); }}
          style={{ width: 120, padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-hi)', color: 'var(--text)', fontSize: 13 }}
        />
        {result && (
          <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--text-sec)' }}>
            {result.total.clips} clips · {result.total.transcriptions} transcriptions
          </span>
        )}
      </div>

      {/* Clips */}
      {(tab === 'all' || tab === 'clips') && result && result.clips.length > 0 && (
        <Card title={`Clips (${result.total.clips})`}>
          <DataTable columns={clipCols} rows={result.clips} rowKey={(c) => c.id} emptyTitle="Aucun clip" />
        </Card>
      )}

      {/* Transcriptions */}
      {(tab === 'all' || tab === 'transcriptions') && result && result.transcriptions.length > 0 && (
        <Card title={`Transcriptions (${result.total.transcriptions})`}>
          <DataTable columns={trCols} rows={result.transcriptions} rowKey={(t) => t.id} emptyTitle="Aucune transcription" />
        </Card>
      )}

      {result && result.clips.length === 0 && result.transcriptions.length === 0 && (
        <Card><p style={{ margin: 0, color: 'var(--text-sec)' }}>Aucun élément pour ces filtres.</p></Card>
      )}

      {/* Pagination */}
      {result && (result.total.clips > result.limit || result.total.transcriptions > result.limit) && (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>← Précédent</Button>
          <span className="mono" style={{ fontSize: 13 }}>Page {result.page}</span>
          <Button
            variant="outline"
            disabled={result.clips.length < result.limit && result.transcriptions.length < result.limit}
            onClick={() => setPage((p) => p + 1)}
          >
            Suivant →
          </Button>
        </div>
      )}
    </div>
  );
}
