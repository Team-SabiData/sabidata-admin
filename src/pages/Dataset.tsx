import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { adminApi, type CatalogResult, type DatasetRelease, type DatasetReleaseDetail } from '../api';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { DataTable, type Column } from '../ui/DataTable';
import { Drawer } from '../ui/Drawer';
import { EmptyState } from '../ui/EmptyState';
import { useToast } from '../ui/Toast';

const field: CSSProperties = {
  width: '100%', padding: '8px 10px', borderRadius: 8,
  border: '1px solid var(--border)', background: 'var(--surface-hi)', color: 'var(--text)',
};

export function Dataset() {
  const [releases, setReleases] = useState<DatasetRelease[]>([]);
  const [version, setVersion] = useState('sabidata-mos-v0.1.0');
  const [aOnly, setAOnly] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { push } = useToast();

  // Catalogue
  const [catalogGroupBy, setCatalogGroupBy] = useState<'language' | 'dialect' | 'quality' | 'tier'>('language');
  const [catalogFilter, setCatalogFilter] = useState({ language: '', dialect: '', quality: '', tier: '' });
  const [catalog, setCatalog] = useState<CatalogResult | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(false);

  // Détail release
  const [selectedRelease, setSelectedRelease] = useState<DatasetReleaseDetail | null>(null);

  const load = useCallback(() => {
    void adminApi.listDatasetReleases()
      .then((r) => setReleases(r.releases))
      .catch((e) => setError((e as Error).message));
  }, []);

  useEffect(() => { load(); }, [load]);

  const loadCatalog = useCallback(() => {
    setCatalogLoading(true);
    const filter = {
      language: catalogFilter.language || undefined,
      dialect: catalogFilter.dialect || undefined,
      quality: (catalogFilter.quality || undefined) as 'A' | 'B' | 'C' | undefined,
      tier: (catalogFilter.tier || undefined) as 'gold' | 'silver' | 'bronze' | undefined,
    };
    void adminApi.catalog(catalogGroupBy, filter)
      .then(setCatalog)
      .catch((e) => push((e as Error).message, 'error'))
      .finally(() => setCatalogLoading(false));
  }, [catalogGroupBy, catalogFilter, push]);

  useEffect(() => { loadCatalog(); }, [loadCatalog]);

  const publish = async () => {
    setBusy(true);
    try {
      const r = await adminApi.createDatasetRelease({
        version: version.trim(),
        filter: { aOnly, commercialOnly: true },
      });
      push(`Release ${r.release.version} · ${r.itemCount} clips`);
      load();
    } catch (e) {
      push((e as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const downloadManifest = async (id: string, ver: string) => {
    try {
      const text = await adminApi.downloadManifest(id);
      const blob = new Blob([text], { type: 'application/x-ndjson' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${ver}-manifest.jsonl`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      push((e as Error).message, 'error');
    }
  };

  const downloadCatalogFile = async (format: 'zip' | 'jsonl') => {
    try {
      const filter = {
        language: catalogFilter.language || undefined,
        dialect: catalogFilter.dialect || undefined,
        quality: (catalogFilter.quality || undefined) as 'A' | 'B' | 'C' | undefined,
        tier: (catalogFilter.tier || undefined) as 'gold' | 'silver' | 'bronze' | undefined,
      };
      const blob = await adminApi.downloadCatalog(format, filter);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sabidata-catalog.${format === 'zip' ? 'zip' : 'jsonl'}`;
      a.click();
      URL.revokeObjectURL(url);
      push(`Catalogue ${format.toUpperCase()} téléchargé`);
    } catch (e) {
      push((e as Error).message, 'error');
    }
  };

  const viewRelease = async (id: string) => {
    try {
      const detail = await adminApi.getDatasetRelease(id);
      setSelectedRelease(detail);
    } catch (e) {
      push((e as Error).message, 'error');
    }
  };

  const columns: Column<DatasetRelease>[] = [
    { key: 'version', label: 'Version', render: (r) => <code>{r.version}</code> },
    {
      key: 'status',
      label: 'Statut',
      render: (r) => <Badge tone={r.status === 'published' ? 'green' : 'amber'}>{r.status}</Badge>,
    },
    {
      key: 'stats',
      label: 'Stats',
      render: (r) => {
        const s = r.stats ?? {};
        return (
          <span className="mono" style={{ fontSize: 12 }}>
            {String(s.clips ?? '—')} clips
            {s.train != null && ` · train ${String(s.train)} / dev ${String(s.dev)} / test ${String(s.test)}`}
          </span>
        );
      },
    },
    {
      key: 'publishedAt',
      label: 'Publié',
      render: (r) => (r.publishedAt ? new Date(r.publishedAt).toLocaleString('fr-FR') : '—'),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <Button variant="outline" onClick={() => viewRelease(r.id)}>Détails</Button>
          <Button variant="outline" onClick={() => downloadManifest(r.id, r.version)}>
            JSONL
          </Button>
        </div>
      ),
    },
  ];

  const catalogCols: Column<{ key: string; count: number }>[] = [
    { key: 'key', label: catalogGroupBy === 'language' ? 'Langue' : catalogGroupBy === 'dialect' ? 'Dialecte' : catalogGroupBy === 'quality' ? 'Qualité' : 'Tier', render: (g) => <code>{g.key}</code> },
    { key: 'count', label: 'Clips', render: (g) => <span className="mono">{g.count}</span> },
  ];

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <h1 style={{ fontSize: 22, margin: 0 }}>Dataset</h1>
      <p style={{ margin: 0, color: 'var(--text-sec)', fontSize: 14 }}>
        Publie un release entraînable : clips validated, qualité A/B, tier gold/silver, consentement commercial,
        splits locuteur 80/10/10, manifeste ordonné.
      </p>
      {error && <p style={{ color: 'var(--red)' }}>{error}</p>}

      <Card title="Nouveau release">
        <div style={{ display: 'grid', gap: 10, maxWidth: 480 }}>
          <label style={{ fontSize: 13, color: 'var(--text-sec)' }}>
            Version
            <input style={{ ...field, marginTop: 4 }} value={version} onChange={(e) => setVersion(e.target.value)} />
          </label>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14 }}>
            <input type="checkbox" checked={aOnly} onChange={(e) => setAOnly(e.target.checked)} />
            A-only (exclure qualité B)
          </label>
          <Button variant="primary" loading={busy} onClick={publish}>
            Publier le release
          </Button>
        </div>
      </Card>

      <Card title={`Releases (${releases.length})`}>
        <DataTable columns={columns} rows={releases} rowKey={(r) => r.id} emptyTitle="Aucun release" />
      </Card>

      {/* Catalogue */}
      <Card
        title="Catalogue qualité"
        actions={
          <div style={{ display: 'flex', gap: 8 }}>
            <Button variant="outline" onClick={() => downloadCatalogFile('zip')}>ZIP</Button>
            <Button variant="outline" onClick={() => downloadCatalogFile('jsonl')}>JSONL</Button>
          </div>
        }
      >
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap', marginBottom: 16 }}>
          <label style={{ fontSize: 12, color: 'var(--text-sec)', display: 'flex', flexDirection: 'column', gap: 4 }}>
            Regrouper par
            <select value={catalogGroupBy} onChange={(e) => setCatalogGroupBy(e.target.value as typeof catalogGroupBy)}>
              <option value="language">Langue</option>
              <option value="dialect">Dialecte</option>
              <option value="quality">Qualité audio</option>
              <option value="tier">Tier annotation</option>
            </select>
          </label>
          <label style={{ fontSize: 12, color: 'var(--text-sec)', display: 'flex', flexDirection: 'column', gap: 4 }}>
            Langue
            <input style={{ ...field, width: 120 }} placeholder="moore" value={catalogFilter.language} onChange={(e) => setCatalogFilter({ ...catalogFilter, language: e.target.value })} />
          </label>
          <label style={{ fontSize: 12, color: 'var(--text-sec)', display: 'flex', flexDirection: 'column', gap: 4 }}>
            Dialecte
            <input style={{ ...field, width: 120 }} placeholder="nord" value={catalogFilter.dialect} onChange={(e) => setCatalogFilter({ ...catalogFilter, dialect: e.target.value })} />
          </label>
          <label style={{ fontSize: 12, color: 'var(--text-sec)', display: 'flex', flexDirection: 'column', gap: 4 }}>
            Qualité
            <select value={catalogFilter.quality} onChange={(e) => setCatalogFilter({ ...catalogFilter, quality: e.target.value })}>
              <option value="">Toutes</option>
              <option value="A">A</option>
              <option value="B">B</option>
              <option value="C">C</option>
            </select>
          </label>
          <label style={{ fontSize: 12, color: 'var(--text-sec)', display: 'flex', flexDirection: 'column', gap: 4 }}>
            Tier
            <select value={catalogFilter.tier} onChange={(e) => setCatalogFilter({ ...catalogFilter, tier: e.target.value })}>
              <option value="">Tous</option>
              <option value="gold">Gold</option>
              <option value="silver">Silver</option>
              <option value="bronze">Bronze</option>
            </select>
          </label>
          <Button variant="primary" loading={catalogLoading} onClick={loadCatalog}>Actualiser</Button>
        </div>
        {catalog && (
          <p style={{ margin: '0 0 12px', fontSize: 13, color: 'var(--text-sec)' }}>
            Total : <strong>{catalog.total}</strong> clips éligibles
          </p>
        )}
        {catalog && catalog.groups.length > 0 ? (
          <DataTable columns={catalogCols} rows={catalog.groups} rowKey={(g) => g.key} emptyTitle="Aucun groupe" />
        ) : (
          <EmptyState title="Aucune donnée" message="Aucun clip validé ne correspond aux filtres." />
        )}
      </Card>

      {/* Drawer détail release */}
      <Drawer open={selectedRelease !== null} title={selectedRelease ? `Release ${selectedRelease.version}` : ''} onClose={() => setSelectedRelease(null)}>
        {selectedRelease && (
          <div style={{ display: 'grid', gap: 16 }}>
            <div style={{ display: 'grid', gap: 4, fontSize: 13 }}>
              <div><strong>Statut :</strong> <Badge tone={selectedRelease.status === 'published' ? 'green' : 'amber'}>{selectedRelease.status}</Badge></div>
              <div><strong>Licence :</strong> {selectedRelease.licenseTag}</div>
              <div><strong>Créé :</strong> {new Date(selectedRelease.createdAt).toLocaleString('fr-FR')}</div>
              {selectedRelease.publishedAt && (
                <div><strong>Publié :</strong> {new Date(selectedRelease.publishedAt).toLocaleString('fr-FR')}</div>
              )}
            </div>
            {selectedRelease.stats && (
              <div style={{ fontSize: 13 }}>
                <strong>Stats :</strong>
                <pre className="mono" style={{ fontSize: 12, marginTop: 4, overflow: 'auto' }}>
                  {JSON.stringify(selectedRelease.stats, null, 2)}
                </pre>
              </div>
            )}
            <div>
              <h3 style={{ fontSize: 14, margin: '0 0 8px' }}>Items ({selectedRelease.items.length})</h3>
              {selectedRelease.items.length === 0 ? (
                <EmptyState title="Aucun item" />
              ) : (
                <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 4, maxHeight: 300, overflowY: 'auto' }}>
                  {selectedRelease.items.slice(0, 100).map((item) => (
                    <li key={item.id} className="mono" style={{ fontSize: 12, display: 'flex', gap: 8 }}>
                      <span style={{ color: 'var(--text-sec)' }}>#{item.ordinal}</span>
                      <Badge tone={item.split === 'train' ? 'green' : item.split === 'dev' ? 'amber' : 'blue'}>{item.split}</Badge>
                      <code>{item.clipId.slice(0, 8)}</code>
                      <span style={{ color: 'var(--text-sec)' }}>{item.relativePath}</span>
                    </li>
                  ))}
                  {selectedRelease.items.length > 100 && (
                    <li style={{ fontSize: 12, color: 'var(--text-sec)' }}>… et {selectedRelease.items.length - 100} autres</li>
                  )}
                </ul>
              )}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
