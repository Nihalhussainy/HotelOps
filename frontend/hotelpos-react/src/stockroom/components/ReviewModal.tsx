import { Field } from './Field';

export function ReviewModal({
  open,
  action,
  form,
  setForm,
  onApprove,
  onReject,
  onClose,
  saving,
}: {
  open: boolean;
  action: 'approve' | 'reject';
  form: any;
  setForm: any;
  onApprove: () => Promise<void>;
  onReject: () => Promise<void>;
  onClose: () => void;
  saving: boolean;
}) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <p className="panel-kicker">{action === 'approve' ? 'Approve Request' : 'Reject Request'}</p>
          </div>
          <button className="close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="modal-body">
          <div className="stack">
            <Field label="Review Note (optional)">
              <textarea rows={4} value={form.reviewNote} onChange={(e) => setForm({ ...form, reviewNote: e.target.value })} />
            </Field>
            <div className="two-col">
              <button type="button" className="tab" onClick={onClose} disabled={saving}>
                Cancel
              </button>
              <button
                type="button"
                className="primary"
                onClick={action === 'approve' ? onApprove : onReject}
                disabled={saving}
                style={action === 'reject' ? { background: 'linear-gradient(135deg, #c0392b, #ff6b6b)' } : undefined}
              >
                {saving ? 'Saving...' : action === 'approve' ? 'Approve' : 'Reject'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
