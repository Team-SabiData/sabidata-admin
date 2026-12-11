import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { adminApi, type RefDialect, type RefLanguage, type RefPrompt } from '../api';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Field } from '../ui/Field';
import { DataTable, type Column } from '../ui/DataTable';
import { ReasonModal } from '../ui/Modal';
import { useToast } from '../ui/Toast';

const field: CSSProperties = {
  width: '100%', padding: '8px 10px', borderRadius: 8,
  border: '1px solid var(--border)', background: 'var(--surface-hi)', color: 'var(--text)',
};

// — Modales d'édition —

function EditLanguageModal({ lang, onClose, onSave }: {
  lang: RefLanguage | null; onClose: () => void;
  onSave: (code: string, patch: { nameFr?: string; isoBcp47?: string; active?: boolean }) => Promise<void>;
}) {
  const [nameFr, setNameFr] = useState('');
  const [isoBcp47, setIsoBcp47] = useState('');
  const [active, setActive] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (lang) {
      setNameFr(lang.nameFr);
      setIsoBcp47(lang.isoBcp47);
      setActive(lang.status === 'active');
      setBusy(false);
      setError(null);
    }
  }, [lang]);

  if (!lang) return null;
  const ready = nameFr.trim().length > 0 && isoBcp47.trim().length > 0 && !busy;

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await onSave(lang.code, { nameFr: nameFr.trim(), isoBcp47: isoBcp47.trim(), active });
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Une erreur est survenue.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div onClick={() => { if (!busy) onClose(); }}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', display: 'grid', placeItems: 'center', zIndex: 100 }}>
      <div role="dialog" aria-modal="true" aria-label="Modifier la langue" className="card"
        onClick={(e) => e.stopPropagation()} style={{ width: 420 }}>
        <h2 style={{ fontSize: 16, margin: '0 0 6px' }}>Modifier la langue</h2>
        <div style={{ display: 'grid', gap: 12, marginTop: 12 }}>
          <Field label="Code">
            <input value={lang.code} disabled style={{ ...field, opacity: 0.5 }} />
          </Field>
          <Field label="Nom FR">
            <input value={nameFr} onChange={(e) => setNameFr(e.target.value)} />
          </Field>
          <Field label="ISO/BCP47">
            <input value={isoBcp47} onChange={(e) => setIsoBcp47(e.target.value)} />
          </Field>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14 }}>
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
            Active
          </label>
          {error && <p style={{ color: 'var(--red)', fontSize: 13, margin: 0 }}>{error}</p>}
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <Button variant="outline" onClick={onClose}>Annuler</Button>
            <Button variant="primary" disabled={!ready} loading={busy} onClick={submit}>Enregistrer</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function EditDialectModal({ dialect, onClose, onSave }: {
  dialect: RefDialect | null; onClose: () => void;
  onSave: (id: string, patch: { nameFr?: string; zone?: string | null; targetHours?: number; active?: boolean }) => Promise<void>;
}) {
  const [nameFr, setNameFr] = useState('');
  const [zone, setZone] = useState('');
  const [targetHours, setTargetHours] = useState(0);
  const [active, setActive] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (dialect) {
      setNameFr(dialect.nameFr);
      setZone(dialect.zone ?? '');
      setTargetHours(dialect.targetHours);
      setActive(dialect.active !== false);
      setBusy(false);
      setError(null);
    }
  }, [dialect]);

  if (!dialect) return null;
  const ready = nameFr.trim().length > 0 && !busy;

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await onSave(dialect.id, {
        nameFr: nameFr.trim(),
        zone: zone.trim() || null,
        targetHours: Number(targetHours) || 0,
        active,
      });
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Une erreur est survenue.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div onClick={() => { if (!busy) onClose(); }}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', display: 'grid', placeItems: 'center', zIndex: 100 }}>
      <div role="dialog" aria-modal="true" aria-label="Modifier le dialecte" className="card"
        onClick={(e) => e.stopPropagation()} style={{ width: 420 }}>
        <h2 style={{ fontSize: 16, margin: '0 0 6px' }}>Modifier le dialecte</h2>
        <div style={{ display: 'grid', gap: 12, marginTop: 12 }}>
          <Field label="Langue / Code">
            <input value={`${dialect.languageCode}/${dialect.code}`} disabled style={{ ...field, opacity: 0.5 }} />
          </Field>
          <Field label="Nom FR">
            <input value={nameFr} onChange={(e) => setNameFr(e.target.value)} />
          </Field>
          <Field label="Zone">
            <input value={zone} onChange={(e) => setZone(e.target.value)} placeholder="Optionnel" />
          </Field>
          <Field label="Heures cibles">
            <input type="number" value={targetHours} onChange={(e) => setTargetHours(Number(e.target.value))} />
          </Field>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14 }}>
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
            Actif
          </label>
          {error && <p style={{ color: 'var(--red)', fontSize: 13, margin: 0 }}>{error}</p>}
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <Button variant="outline" onClick={onClose}>Annuler</Button>
            <Button variant="primary" disabled={!ready} loading={busy} onClick={submit}>Enregistrer</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function EditPromptModal({ prompt, onClose, onSave }: {
  prompt: RefPrompt | null; onClose: () => void;
  onSave: (stableId: string, patch: { text?: string; active?: boolean }) => Promise<void>;
}) {
  const [text, setText] = useState('');
  const [active, setActive] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (prompt) {
      setText(prompt.text);
      setActive(prompt.active !== false);
      setBusy(false);
      setError(null);
    }
  }, [prompt]);

  if (!prompt) return null;
  const ready = text.trim().length > 0 && !busy;

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await onSave(prompt.stableId, { text: text.trim(), active });
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Une erreur est survenue.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div onClick={() => { if (!busy) onClose(); }}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', display: 'grid', placeItems: 'center', zIndex: 100 }}>
      <div role="dialog" aria-modal="true" aria-label="Modifier le prompt" className="card"
        onClick={(e) => e.stopPropagation()} style={{ width: 480 }}>
        <h2 style={{ fontSize: 16, margin: '0 0 6px' }}>Modifier le prompt</h2>
        <div style={{ display: 'grid', gap: 12, marginTop: 12 }}>
          <Field label="Stable ID">
            <input value={prompt.stableId} disabled style={{ ...field, opacity: 0.5 }} />
          </Field>
          <Field label="Texte">
            <textarea style={{ ...field, minHeight: 80 }} value={text} onChange={(e) => setText(e.target.value)} />
          </Field>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14 }}>
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
            Actif
          </label>
          {error && <p style={{ color: 'var(--red)', fontSize: 13, margin: 0 }}>{error}</p>}
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <Button variant="outline" onClick={onClose}>Annuler</Button>
            <Button variant="primary" disabled={!ready} loading={busy} onClick={submit}>Enregistrer</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// — Page principale —

export function Reference() {
  const [languages, setLanguages] = useState<RefLanguage[]>([]);
  const [dialects, setDialects] = useState<RefDialect[]>([]);
  const [prompts, setPrompts] = useState<RefPrompt[]>([]);
  const [error, setError] = useState<string | null>(null);
  const { push } = useToast();

  const [langForm, setLangForm] = useState({ code: '', nameFr: '', isoBcp47: '' });
  const [diaForm, setDiaForm] = useState({ languageCode: 'moore', code: '', nameFr: '', zone: '', targetHours: 30 });
  const [prmForm, setPrmForm] = useState({ stableId: '', languageCode: 'moore', dialectCode: '', text: '' });

  const [editLang, setEditLang] = useState<RefLanguage | null>(null);
  const [editDia, setEditDia] = useState<RefDialect | null>(null);
  const [editPrm, setEditPrm] = useState<RefPrompt | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'language' | 'dialect' | 'prompt'; id: string; label: string } | null>(null);

  const load = useCallback(() => {
    void Promise.all([adminApi.languages(), adminApi.dialects(), adminApi.prompts()])
      .then(([l, d, p]) => {
        setLanguages(l.languages);
        setDialects(d.dialects);
        setPrompts(p.prompts);
      })
      .catch((e) => setError((e as Error).message));
  }, []);

  useEffect(() => { load(); }, [load]);

  const createLang = async () => {
    try {
      await adminApi.createLanguage(langForm);
      setLangForm({ code: '', nameFr: '', isoBcp47: '' });
      load();
      push('Langue créée');
    } catch (e) {
      push((e as Error).message, 'error');
    }
  };

  const createDia = async () => {
    try {
      await adminApi.createDialect({
        ...diaForm,
        zone: diaForm.zone || undefined,
        targetHours: Number(diaForm.targetHours) || 0,
      });
      setDiaForm((f) => ({ ...f, code: '', nameFr: '', zone: '' }));
      load();
      push('Dialecte créé');
    } catch (e) {
      push((e as Error).message, 'error');
    }
  };

  const createPrm = async () => {
    try {
      await adminApi.createPrompt({
        stableId: prmForm.stableId,
        languageCode: prmForm.languageCode,
        dialectCode: prmForm.dialectCode || undefined,
        text: prmForm.text,
      });
      setPrmForm((f) => ({ ...f, stableId: '', text: '' }));
      load();
      push('Prompt créé');
    } catch (e) {
      push((e as Error).message, 'error');
    }
  };

  const saveLang = async (code: string, patch: { nameFr?: string; isoBcp47?: string; active?: boolean }) => {
    await adminApi.updateLanguage(code, patch);
    load();
    push('Langue mise à jour');
  };

  const saveDia = async (id: string, patch: { nameFr?: string; zone?: string | null; targetHours?: number; active?: boolean }) => {
    await adminApi.updateDialect(id, patch);
    load();
    push('Dialecte mis à jour');
  };

  const savePrm = async (stableId: string, patch: { text?: string; active?: boolean }) => {
    await adminApi.updatePrompt(stableId, patch);
    load();
    push('Prompt mis à jour');
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.type === 'language') {
        await adminApi.deleteLanguage(deleteTarget.id);
      } else if (deleteTarget.type === 'dialect') {
        await adminApi.deleteDialect(deleteTarget.id);
      } else {
        await adminApi.deletePrompt(deleteTarget.id);
      }
      push('Élément désactivé');
      load();
    } catch (e) {
      push((e as Error).message, 'error');
    }
    setDeleteTarget(null);
  };

  const langCols: Column<RefLanguage>[] = [
    { key: 'code', label: 'Code', render: (l) => <code>{l.code}</code> },
    { key: 'nameFr', label: 'Nom FR' },
    { key: 'isoBcp47', label: 'ISO', render: (l) => <code>{l.isoBcp47}</code> },
    {
      key: 'status',
      label: 'Statut',
      render: (l) => <Badge tone={l.status === 'active' ? 'green' : 'neutral'}>{l.status}</Badge>,
    },
    {
      key: 'actions',
      label: '',
      render: (l) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <Button variant="outline" onClick={() => setEditLang(l)}>Modifier</Button>
          {l.status === 'active' && (
            <Button variant="danger" onClick={() => setDeleteTarget({ type: 'language', id: l.code, label: l.nameFr })}>
              Désactiver
            </Button>
          )}
        </div>
      ),
    },
  ];

  const diaCols: Column<RefDialect>[] = [
    { key: 'code', label: 'Code', render: (d) => <code>{d.languageCode}/{d.code}</code> },
    { key: 'nameFr', label: 'Nom FR' },
    { key: 'zone', label: 'Zone', render: (d) => d.zone ?? '—' },
    { key: 'targetHours', label: 'Heures', render: (d) => `${d.targetHours}h` },
    {
      key: 'active',
      label: 'Statut',
      render: (d) => <Badge tone={d.active !== false ? 'green' : 'neutral'}>{d.active !== false ? 'actif' : 'inactif'}</Badge>,
    },
    {
      key: 'actions',
      label: '',
      render: (d) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <Button variant="outline" onClick={() => setEditDia(d)}>Modifier</Button>
          {d.active !== false && (
            <Button variant="danger" onClick={() => setDeleteTarget({ type: 'dialect', id: d.id, label: `${d.languageCode}/${d.code}` })}>
              Désactiver
            </Button>
          )}
        </div>
      ),
    },
  ];

  const prmCols: Column<RefPrompt>[] = [
    { key: 'stableId', label: 'ID', render: (p) => <code>{p.stableId}</code> },
    { key: 'languageCode', label: 'Langue' },
    {
      key: 'text',
      label: 'Texte',
      render: (p) => (
        <span style={{ maxWidth: 300, display: 'inline-block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {p.text}
        </span>
      ),
    },
    {
      key: 'active',
      label: 'Statut',
      render: (p) => <Badge tone={p.active !== false ? 'green' : 'neutral'}>{p.active !== false ? 'actif' : 'inactif'}</Badge>,
    },
    {
      key: 'actions',
      label: '',
      render: (p) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <Button variant="outline" onClick={() => setEditPrm(p)}>Modifier</Button>
          {p.active !== false && (
            <Button variant="danger" onClick={() => setDeleteTarget({ type: 'prompt', id: p.stableId, label: p.stableId })}>
              Désactiver
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <h1 style={{ fontSize: 22, margin: 0 }}>Référentiel</h1>
      <p style={{ margin: 0, color: 'var(--text-sec)', fontSize: 14 }}>
        Langues, dialectes et prompts — source de vérité pour le dataset.
      </p>
      {error && <p style={{ color: 'var(--red)' }}>{error}</p>}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <Card title={`Langues (${languages.length})`}>
          <DataTable columns={langCols} rows={languages} rowKey={(l) => l.id} emptyTitle="Aucune langue" />
          <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
            <input style={field} placeholder="code (moore)" value={langForm.code} onChange={(e) => setLangForm({ ...langForm, code: e.target.value })} />
            <input style={field} placeholder="Nom FR" value={langForm.nameFr} onChange={(e) => setLangForm({ ...langForm, nameFr: e.target.value })} />
            <input style={field} placeholder="ISO/BCP47 (mos)" value={langForm.isoBcp47} onChange={(e) => setLangForm({ ...langForm, isoBcp47: e.target.value })} />
            <Button variant="primary" onClick={createLang}>Ajouter langue</Button>
          </div>
        </Card>

        <Card title={`Dialectes (${dialects.length})`}>
          <DataTable columns={diaCols} rows={dialects} rowKey={(d) => d.id} emptyTitle="Aucun dialecte" />
          <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
            <input style={field} placeholder="languageCode" value={diaForm.languageCode} onChange={(e) => setDiaForm({ ...diaForm, languageCode: e.target.value })} />
            <input style={field} placeholder="code" value={diaForm.code} onChange={(e) => setDiaForm({ ...diaForm, code: e.target.value })} />
            <input style={field} placeholder="Nom FR" value={diaForm.nameFr} onChange={(e) => setDiaForm({ ...diaForm, nameFr: e.target.value })} />
            <input style={field} placeholder="Zone" value={diaForm.zone} onChange={(e) => setDiaForm({ ...diaForm, zone: e.target.value })} />
            <Button variant="primary" onClick={createDia}>Ajouter dialecte</Button>
          </div>
        </Card>
      </div>

      <Card title={`Prompts (${prompts.length})`}>
        <DataTable columns={prmCols} rows={prompts} rowKey={(p) => p.id} emptyTitle="Aucun prompt" />
        <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
          <input style={field} placeholder="stableId (p21)" value={prmForm.stableId} onChange={(e) => setPrmForm({ ...prmForm, stableId: e.target.value })} />
          <input style={field} placeholder="languageCode" value={prmForm.languageCode} onChange={(e) => setPrmForm({ ...prmForm, languageCode: e.target.value })} />
          <input style={field} placeholder="dialectCode (optionnel)" value={prmForm.dialectCode} onChange={(e) => setPrmForm({ ...prmForm, dialectCode: e.target.value })} />
          <textarea style={{ ...field, minHeight: 72 }} placeholder="Texte du prompt" value={prmForm.text} onChange={(e) => setPrmForm({ ...prmForm, text: e.target.value })} />
          <Button variant="primary" onClick={createPrm}>Ajouter prompt</Button>
        </div>
      </Card>

      <EditLanguageModal lang={editLang} onClose={() => setEditLang(null)} onSave={saveLang} />
      <EditDialectModal dialect={editDia} onClose={() => setEditDia(null)} onSave={saveDia} />
      <EditPromptModal prompt={editPrm} onClose={() => setEditPrm(null)} onSave={savePrm} />
      <ReasonModal
        open={deleteTarget !== null}
        title="Désactiver l'élément"
        description={`« ${deleteTarget?.label ?? ''} » sera désactivé. Si l'élément est encore utilisé, l'opération sera refusée.`}
        confirmLabel="Désactiver"
        danger
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
