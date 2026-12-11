import { useCallback, useEffect, useRef, useState } from 'react';
import {
  adminApi,
  type SupportConversation,
  type SupportConversationDetail,
  type SupportMessage,
} from '../api';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { ReasonModal } from '../ui/Modal';
import { EmptyState } from '../ui/EmptyState';
import { useToast } from '../ui/Toast';
import { useCounts } from '../AppShell';

const statusTone = { open: 'green', closed: 'neutral' } as const;
const statusLabel: Record<string, string> = { open: 'ouverte', closed: 'clôturée' };

export function Support() {
  const [conversations, setConversations] = useState<SupportConversation[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [detail, setDetail] = useState<SupportConversationDetail | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [closing, setClosing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'closed'>('all');
  const [error, setError] = useState<string | null>(null);
  const { push } = useToast();
  const { reload: reloadCounts } = useCounts();
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadList = useCallback(() => {
    const filter = statusFilter === 'all' ? undefined : { status: statusFilter };
    void adminApi.supportConversations(filter)
      .then((r) => setConversations(r.conversations))
      .catch((e) => setError((e as Error).message));
  }, [statusFilter]);

  useEffect(() => { loadList(); }, [loadList]);

  const loadDetail = useCallback((id: string) => {
    void adminApi.supportConversation(id)
      .then((d) => {
        setDetail(d);
        void adminApi.supportMarkRead(id).catch(() => {});
      })
      .catch((e) => setError((e as Error).message));
  }, []);

  useEffect(() => {
    if (selected) loadDetail(selected);
    else setDetail(null);
  }, [selected, loadDetail]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [detail?.messages.length]);

  const send = async () => {
    if (!selected || !draft.trim() || sending) return;
    setSending(true);
    try {
      const r = await adminApi.supportSendMessage(selected, draft.trim());
      setDetail((d) => d ? { ...d, messages: [...d.messages, r.message] } : d);
      setDraft('');
      loadList();
    } catch (e) {
      push((e as Error).message, 'error');
    } finally {
      setSending(false);
    }
  };

  const confirmClose = async () => {
    if (!selected) return;
    try {
      await adminApi.supportClose(selected);
      setClosing(false);
      push('Conversation clôturée');
      setSelected(null);
      loadList();
      reloadCounts();
    } catch (e) {
      push((e as Error).message, 'error');
    }
  };

  const isOpen = detail?.conversation.status === 'open';

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <h1 style={{ fontSize: 22, margin: 0 }}>Support</h1>
      {error && <p style={{ color: 'var(--red)' }}>{error}</p>}

      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 16, minHeight: 480 }}>
        {/* Liste des conversations */}
        <Card
          title="Conversations"
          actions={
            <select
              aria-label="Filtrer par statut"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'open' | 'closed')}
              style={{ fontSize: 12 }}
            >
              <option value="all">Toutes</option>
              <option value="open">Ouvertes</option>
              <option value="closed">Clôturées</option>
            </select>
          }
        >
          {conversations.length === 0 ? (
            <EmptyState title="Aucune conversation" message="Les utilisateurs peuvent ouvrir un fil depuis l'app." />
          ) : (
            <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 4 }}>
              {conversations.map((c) => (
                <li key={c.id}>
                  <button
                    onClick={() => setSelected(c.id)}
                    style={{
                      width: '100%', textAlign: 'left', padding: '10px 12px',
                      borderRadius: 'var(--radius-ctl)', border: '1px solid var(--border)',
                      background: selected === c.id ? 'var(--surface-hi)' : 'transparent',
                      cursor: 'pointer', color: 'var(--text)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <strong style={{ fontSize: 13 }}>{c.userName ?? c.userId.slice(0, 8)}</strong>
                      {c.unreadForStaff > 0 && (
                        <Badge tone="amber">{c.unreadForStaff} non lu{c.unreadForStaff > 1 ? 's' : ''}</Badge>
                      )}
                      <span style={{ marginLeft: 'auto' }}>
                        <Badge tone={statusTone[c.status]}>{statusLabel[c.status]}</Badge>
                      </span>
                    </div>
                    {c.subject && (
                      <div style={{ fontSize: 12, color: 'var(--text-sec)', marginBottom: 2 }}>{c.subject}</div>
                    )}
                    <div style={{ fontSize: 11, color: 'var(--text-sec)' }} className="mono">
                      {c.lastMessageAt
                        ? new Date(c.lastMessageAt).toLocaleString('fr-FR')
                        : new Date(c.createdAt).toLocaleString('fr-FR')}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Vue conversation */}
        <Card
          title={detail ? `Conversation — ${detail.conversation.userName ?? detail.conversation.userId.slice(0, 8)}` : 'Sélectionner une conversation'}
          actions={
            detail && isOpen ? (
              <Button variant="danger" onClick={() => setClosing(true)}>Clôturer</Button>
            ) : undefined
          }
        >
          {!detail ? (
            <EmptyState title="Aucune sélection" message="Choisissez une conversation à gauche." />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%' }}>
              {/* Messages */}
              <div style={{ flex: 1, overflowY: 'auto', display: 'grid', gap: 8, maxHeight: 380, padding: '4px 0' }}>
                {detail.messages.length === 0 ? (
                  <EmptyState title="Aucun message" />
                ) : (
                  detail.messages.map((m: SupportMessage) => (
                    <div
                      key={m.id}
                      style={{
                        display: 'flex',
                        justifyContent: m.senderRole === 'staff' ? 'flex-end' : 'flex-start',
                      }}
                    >
                      <div
                        style={{
                          maxWidth: '70%',
                          padding: '8px 12px',
                          borderRadius: 'var(--radius-ctl)',
                          background: m.senderRole === 'staff' ? 'var(--accent)' : 'var(--surface-hi)',
                          color: m.senderRole === 'staff' ? '#0C1020' : 'var(--text)',
                          fontSize: 13,
                          whiteSpace: 'pre-wrap',
                          wordBreak: 'break-word',
                        }}
                      >
                        {m.body}
                        <div style={{ fontSize: 10, opacity: 0.6, marginTop: 4 }} className="mono">
                          {new Date(m.createdAt).toLocaleString('fr-FR')}
                          {m.senderRole === 'staff' && ' · staff'}
                        </div>
                      </div>
                    </div>
                  ))
                )}
                <div ref={bottomRef} />
              </div>

              {/* Zone de saisie */}
              {isOpen ? (
                <div style={{ display: 'flex', gap: 8 }}>
                  <textarea
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void send();
                      }
                    }}
                    placeholder="Répondre… (Entrée pour envoyer, Maj+Entrée pour saut de ligne)"
                    rows={2}
                    style={{
                      flex: 1, resize: 'none', padding: '8px 10px',
                      borderRadius: 'var(--radius-ctl)', border: '1px solid var(--border)',
                      background: 'var(--surface-hi)', color: 'var(--text)', fontSize: 13,
                    }}
                  />
                  <Button variant="primary" loading={sending} disabled={!draft.trim()} onClick={send}>
                    Envoyer
                  </Button>
                </div>
              ) : (
                <p style={{ margin: 0, fontSize: 13, color: 'var(--text-sec)' }}>
                  Cette conversation est clôturée.
                </p>
              )}
            </div>
          )}
        </Card>
      </div>

      <ReasonModal
        open={closing}
        title="Clôturer la conversation"
        description="La conversation sera marquée comme clôturée. Le contributeur pourra en ouvrir une nouvelle."
        confirmLabel="Clôturer"
        danger
        onConfirm={confirmClose}
        onClose={() => setClosing(false)}
      />
    </div>
  );
}
