import React, { useState } from 'react';
import { RotateCcw, X, CheckCircle, Layers } from 'lucide-react';
import { api } from '../services/api';

export default function UndoToast({ message, onUndoCompleted, onClose }) {
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const handleUndo = async () => {
    setLoading(true);
    try {
      const res = await api.performUndo();
      setSuccessMsg(res.message || 'Action undone!');
      setTimeout(() => {
        if (onUndoCompleted) {
          onUndoCompleted();
        }
        if (onClose) {
          onClose();
        }
      }, 1200);
    } catch (err) {
      alert(err.message || 'Undo operation failed.');
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex items-center bg-brand-900 text-white px-4 py-3 rounded-xl shadow-2xl border border-brand-700 max-w-md">
      <div className="mr-3 p-1.5 bg-blush-500/20 text-blush-200 rounded-lg">
        <Layers className="w-5 h-5 text-blush-200" />
      </div>

      <div className="flex-1 mr-4">
        {successMsg ? (
          <p className="text-xs font-semibold text-brand-200 flex items-center gap-1.5">
            <CheckCircle className="w-4 h-4" /> {successMsg}
          </p>
        ) : (
          <div>
            <p className="text-xs font-medium text-white">{message}</p>
          </div>
        )}
      </div>

      {!successMsg && (
        <div className="flex items-center space-x-2">
          <button
            onClick={handleUndo}
            disabled={loading}
            className="flex items-center space-x-1 px-3 py-1.5 bg-blush-500 hover:bg-blush-600 text-white font-bold text-xs rounded-lg transition disabled:opacity-50"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Reverting...' : 'Undo'}</span>
          </button>

          <button
            onClick={onClose}
            className="text-brand-200 hover:text-white p-1 rounded transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
