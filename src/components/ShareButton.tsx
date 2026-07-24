import { useState } from 'react';
import { buildShareUrl } from '../lib/share.ts';
import type { TrackerList } from '../types.ts';
import { Modal } from './Modal.tsx';

export function ShareButton({ list }: { list: TrackerList | undefined }) {
  const [url, setUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const openShare = () => {
    if (!list) return;
    const base = typeof window !== 'undefined' ? window.location.href : '';
    setUrl(buildShareUrl(base, { name: list.name, ids: list.completed }));
    setCopied(false);
  };

  const copy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className="btn btn-sm"
        onClick={openShare}
        disabled={!list || list.completed.length === 0}
        title={
          list && list.completed.length === 0
            ? 'Mark some sites as visited first'
            : 'Create a shareable link'
        }
      >
        Share
      </button>
      {url && (
        <Modal title="Share this list" onClose={() => setUrl(null)}>
          <p style={{ marginTop: 0, color: 'var(--text-dim)', fontSize: '0.88rem' }}>
            Anyone opening this link can import <b>{list?.name}</b> ({list?.completed.length} sites)
            as a new list of their own.
          </p>
          <textarea readOnly value={url} onFocus={(e) => e.currentTarget.select()} />
          <div className="row">
            <button type="button" className="btn" onClick={() => setUrl(null)}>
              Close
            </button>
            <button type="button" className="btn btn-primary" onClick={copy}>
              {copied ? 'Copied!' : 'Copy link'}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
