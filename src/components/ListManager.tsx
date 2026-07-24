import { useState } from 'react';
import type { UseLists } from '../hooks/useLists.ts';
import { Modal } from './Modal.tsx';

type Dialog = { kind: 'create' | 'rename' } | null;

export function ListManager({ lists }: { lists: UseLists }) {
  const [dialog, setDialog] = useState<Dialog>(null);
  const [name, setName] = useState('');

  const open = (d: Dialog, initial = '') => {
    setName(initial);
    setDialog(d);
  };

  const submit = () => {
    if (!dialog) return;
    if (dialog.kind === 'create') lists.createList(name);
    else lists.renameActive(name);
    setDialog(null);
  };

  const confirmDelete = () => {
    if (
      lists.lists.length > 1 &&
      window.confirm(`Delete list "${lists.active?.name}"? This cannot be undone.`)
    ) {
      lists.deleteActive();
    } else if (lists.lists.length <= 1) {
      window.alert('You need at least one list. Rename it or create another first.');
    }
  };

  return (
    <>
      <label className="visually-hidden" htmlFor="list-select">
        Active list
      </label>
      <select
        id="list-select"
        className="control list-select"
        value={lists.activeId}
        onChange={(e) => lists.selectList(e.target.value)}
      >
        {lists.lists.map((l) => (
          <option key={l.id} value={l.id}>
            {l.name} ({l.completed.length})
          </option>
        ))}
      </select>
      <button type="button" className="btn btn-sm" onClick={() => open({ kind: 'create' })}>
        + New
      </button>
      <button
        type="button"
        className="btn btn-sm"
        onClick={() => open({ kind: 'rename' }, lists.active?.name ?? '')}
      >
        Rename
      </button>
      <button type="button" className="btn btn-sm btn-danger" onClick={confirmDelete}>
        Delete
      </button>

      {dialog && (
        <Modal
          title={dialog.kind === 'create' ? 'New list' : 'Rename list'}
          onClose={() => setDialog(null)}
        >
          <input
            className="control"
            autoFocus
            value={name}
            placeholder="e.g. Europe 2026"
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submit();
            }}
          />
          <div className="row">
            <button type="button" className="btn" onClick={() => setDialog(null)}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={submit} disabled={!name.trim()}>
              {dialog.kind === 'create' ? 'Create' : 'Save'}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
